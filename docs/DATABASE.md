# Database Schema — MongoDB Atlas + Mongoose

Status: **schema design document**. No application code exists yet; this document describes the data model only. It does **not** implement, scaffold, or migrate anything.

## 0. Scope and sources

### Source-of-truth ordering

Per `AGENTS.md` §0/§1, decisions are read in this order:

1. `docs/requirements.md` — approved scope, roles, constraints, finalized decisions (binding).
2. `docs/USER-JOURNEY.md` — role journeys, states, pending U-items (not approved until confirmed).
3. `docs/ARCHITECTURE.md` — confirmed stack + data model; its §7 "MongoDB and Mongoose" is the approved baseline for this schema. Its §0 marks `AD-*` items as **proposals** and §14 marks `AR-*` items as **pending**; conflicts are reported in §24 and unresolved items in §25 below.
4. `docs/design.md` — API contract + business-flow notes; its §2 storage section and §5 deployment notes are **superseded** by `ARCHITECTURE.md`; its §1 `A*` items are **not approved** and must not be guessed (`AGENTS.md` §0, `design.md` §1, `USER-JOURNEY.md` §6).

### Technology

- **MongoDB Atlas**, **Mongoose** ODM, **Node.js + Express.js + TypeScript**. **Not** PostgreSQL, **not** Prisma, no SQL. (`requirements.md` finalized decision #7; `ARCHITECTURE.md` §0; `AGENTS.md` §0.)
- This is **document-oriented** design: references + selective embedding; no foreign keys; integrity enforced by unique indexes, atomic single-document updates, schema validation, and application-level invariants (`AGENTS.md` §7; `ARCHITECTURE.md` §3).

### Binding scope constraints (restated, not extended)

- Roles: exactly `passenger`, `operator`, `admin`; one role per user; enforced server-side per request. (`requirements.md` §Roles.)
- **Max 100 seats per scheduled departure. Fixed. One seat class. No dynamic capacity.** (`requirements.md` §Constraints #2–3.)
- Specific seat selection; **a seat can be sold at most once per departure; duplicate bookings prevented in the database.** (`requirements.md` §Constraints #3, finalized #3; `AGENTS.md` §7.)
- **No per-person or per-booking ticket cap.** (`requirements.md` §Constraints.)
- Seat hold: **atomic claim at booking creation; 10 minutes; released lazily; no cron.** (finalized #9; `AGENTS.md` §7; `ARCHITECTURE.md` §8.)
- Paid after expiry → **`MANUAL_REVIEW`; passenger notified; no alternative seat; no automatic refund.** (finalized #10; `ARCHITECTURE.md` §9.)
- Fare: **one fare per route, admin-set; integer minor units; total = fare × seat count, computed server-side; fare snapshotted onto booking; later fare changes don't alter existing bookings; no fare → booking blocked.** (finalized #1; `requirements.md` Booking rules; `AGENTS.md` §7.)
- **No cancellation, no automatic refunds, no refund dashboard, no waitlist, no seat classes/quotas, no multi-leg, no recurrence unless A4 is approved.** (`requirements.md` Out of scope; `AGENTS.md` §0.)
- Only **A2** (10-minute hold) and **A3** (`MANUAL_REVIEW` after expiry) among the `design.md` §1 questions are **resolved**; everything else remains pending (§25).

### Task-wording mapping to approved names

The task lists entities in plain language; the approved schema names differ. No new collections are invented.

| Task wording | Approved model in these docs |
|---|---|
| Users | `users` collection |
| Trains | `trains` collection |
| Routes and Stations | `routes` collection (`origin`, `destination`). **No `stations` collection exists in the approved model.** See §7 and contradiction C-1. |
| Schedules | `departures` collection (a concrete dated scheduled departure; `design.md` A4 proposes no recurrence; "schedule" in operator journeys refers to managing `departures`). No separate `schedules` collection. |
| Seats or seat availability | **Seats embedded** in each `departure` as exactly 100 subdocuments; **no separate `seats` collection** (`ARCHITECTURE.md` AD-4, §7–8; `design.md` §2; `C-2` resolved in `ARCHITECTURE.md` §1). Sold/held state is derived from `seat.bookingId`. |
| Bookings | `bookings` collection |
| Payments | `payments` collection |

### Supporting collections also required by the approved model

These are not in the task list but are mandated by `ARCHITECTURE.md` §5/§7 and are part of the schema:

- `sessions` — server-issued auth sessions.
- `email_verification_tokens` — hashed, single-use, expiring email-verification tokens.
- `fares` — one fare per route (`routeId` unique).

### Collections explicitly NOT created

No `stations`, `schedules`, `seats`, `seat_holds`, `cancellations`, `refunds`, `waitlists`, `seat_classes`, `recurrence`, `notifications`, `outbox`, `audit_log`, `rate_limits`, `password_reset_tokens`, `carts`, `pnr`, or multi-leg tables. (Non-goals `requirements.md` §"Out of scope"; `ARCHITECTURE.md` §15; no approval for anything extra. `ARCHITECTURE.md` §0 AD-9 + §10: no queue/outbox for email; `ARCHITECTURE.md` §11 AR-2: rate-limit mechanism pending, no approved collection; `design.md` A9: password reset not built; U1/AR-7: no invented PNR.) Anything not listed above requires approval before adding (`AGENTS.md` §2–3, §11).

---

## 1. Cross-cutting conventions

### Identifiers

- Every collection has `_id` of BSON type **ObjectId**, generated by Mongoose. Primary key name `_id`.
- References are `mongoose.Schema.Types.ObjectId` with `ref` to the target model; **no database-enforced foreign keys** in MongoDB; referential integrity is an application responsibility plus targeted unique indexes.
- Internal references use `ObjectId`. The exposed **booking reference format is unresolved (U1 + `ARCHITECTURE.md` AR-7)**: raw `_id`, a human-readable reference, or other format is **not decided**; **no PNR/QR/ticket format is invented**. (`ARCHITECTURE.md` §1 C-3 + this doc's C-3; UUID wording is in committed `USER-JOURNEY.md` U1, not `design.md`; MongoDB uses ObjectId; `design.md` §2 superseded.) A separate string field could be added later without changing `_id`, but only once U1 is confirmed.
- ObjectId inputs are validated at the boundary (Zod + Mongoose); malformed ids are rejected (`ARCHITECTURE.md` §11).

### Collection and field naming

- Collections: **plural**, per `ARCHITECTURE.md` §7 (`users`, `trains`, `routes`, `fares`, `departures`, `bookings`, `payments`, `sessions`, `email_verification_tokens`). Mongoose model names singular; collection names explicit.
- Fields: **camelCase**. Embedded arrays/objects camelCase. Field names pinned by approved docs are used verbatim (e.g. `passwordHash`, `emailVerifiedAt`, `operatorId`, `amountMinor`, `currency`, `routeId`, `trainId`, `departureId`, `userId`, `bookingId`, `departureAt`, `providerTxnId`, `confirmationEmailSentAt`, `expiresAt`, `usedAt`, `tokenHash`, `totalMinor`, `status`, `number`, `bookingId` on seats).
- Field names **not pinned** by approved docs are **schema-naming choices** and are marked "(naming choice)"; they are consistent within this document and require no business decision, but are not approved API contracts. Approved REST contract uses e.g. `{ seatNumber, passengerName }` in `POST /bookings` (`design.md` §4); the embedded seat field inside `departures` is `number` (`ARCHITECTURE.md` §8). Persisted booking seat-line names are a naming choice; the **content** (seat number, passenger name, price snapshot) is pinned.

### Enums

String enums, **UPPERCASE**, validated. Pinned values:

- `users.role`: **`passenger` | `operator` | `admin`** (lowercase! `requirements.md` §Roles). Note contradiction C-2: `USER-JOURNEY.md` writes `OPERATOR`/`ADMIN`; approved binding names are lowercase.
- Seat `status`: **`AVAILABLE` | `BLOCKED`** (`ARCHITECTURE.md` §8). "Booked/sold" is **not** a third status; it is derived from `bookingId != null`. A seat is **free** only when `status = AVAILABLE` **and** `bookingId = null` (after lazy expiry has run). (`design.md` §3; `ARCHITECTURE.md` §8.)
- `bookings.status`: **`PENDING_PAYMENT` | `CONFIRMED` | `EXPIRED` | `PAYMENT_FAILED` | `MANUAL_REVIEW`** (`design.md` §3; `USER-JOURNEY.md` §2.5/2.6; `ARCHITECTURE.md` §8–9). No `CANCELLED`, no `REFUNDED`, no `WAITLISTED`.
- `payments.status`: **`INITIATED` | `PAID` | `PAYMENT_FAILED`** (`ARCHITECTURE.md` §9 uses `INITIATED`→`PAID`, and `PAYMENT_FAILED`; `design.md` §3 `Payment(INITIATED)`; `USER-JOURNEY.md` 4.5 shows `PENDING`/`INITIATED` and `PAID`). See contradiction C-5 and §25 for exact-vocabulary caveats. `PAYMENT_FAILED` also exists as a **booking** status; the two layers are distinct. No `REFUNDED`/`REFUND_*`, no `CANCELLED`.
- `payments.provider`: **`sslcommerz`** (SSLCommerz; `requirements.md` #4 SSLCommerz **behind a replaceable provider interface**; `ARCHITECTURE.md` AD-7 implementation pending; field exists for that; no other provider approved). Provider **name** string, not enum-locked to one value, but only SSLCommerz is approved today.

### Required vs optional

- `required` fields are mandatory; **optional** fields are absent (`undefined`) or `null` where a value is unknown; explicit `null` used for `seat.bookingId`, `train.operatorId`, `user.emailVerifiedAt`, `token.usedAt`. Distinguish `null` (known-empty) from absent. No `undefined` persisted.
- `timestamps: true` on every collection → `createdAt`, `updatedAt` (Date, UTC), server-set, not client-set. (`ARCHITECTURE.md` §7.)
- `_id` on embedded subdocuments is disabled (`_id: false`) for seats and booking seat lines; identity inside an array is by `number` / `seatNumber`, not subdocument `_id`. (Schema choice consistent with `ARCHITECTURE.md` §8 shape.)

### Time

- All timestamps **UTC** `Date`; **no server-local time**; no client-set times. (`AGENTS.md` §7; `ARCHITECTURE.md` §7.)
- `departureAt` UTC; only future departures are listed/bookable (application query filter; **not** a schema constraint); display/search timezone **pending A10** (proposed `Asia/Dhaka`, not confirmed); no per-record timezone field in schema.
- Hold expiry derived from `bookings.expiresAt`, stored UTC. Clock used is server UTC. 10-minute hold length is an **approved constant** (`requirements.md` #9); it is **not** a per-record field and should be read from a single approved configuration/source, not re-derived per seat; no hardcoded value inside schema. No hold-extension rule is approved.

### Money

- **Integer minor units. No floats. Explicit `currency`.** (`AGENTS.md` §7; `ARCHITECTURE.md` §7; `design.md` §4.) BSON integer (Mongoose `Number` + integer validator; never `Decimal128`-as-float; no `Decimal128` needed since amounts are integers; no percentages).
- Pinned names: `amountMinor`, `totalMinor`, `currency`. Per-seat line price name `priceMinor` is a **naming choice** mirroring `ARCHITECTURE.md` §7 "price"; fare-snapshot per-seat name `amountMinorPerSeat` is a **naming choice**. Fare field `amountMinor` per `ARCHITECTURE.md` §7.
- `totalMinor = fare × seatCount`, computed **server-side** at booking; client-supplied amounts ignored; **no client-set price/status ever read**. (`AGENTS.md` §7; `design.md` §4.)
- **Currency value is PENDING A1.** `currency` is required explicit string; suggested ISO-4217 3-letter uppercase format; `design.md` proposes **BDT + poisha (1 BDT = 100)** but it is **not approved**; schema does not hardcode a currency value; no multi-currency conversion is approved; single platform currency expected once A1 is confirmed; payment currency must match booking currency and be verified against the provider. Nothing invented.
- Minimum fare: `amountMinor` **integer ≥ 1** (zero/negative rejected per `USER-JOURNEY.md` 4.3; no invented "free fare"). If no `fares` document exists → booking blocked, no invented price ("Fare not set"; `USER-JOURNEY.md` 4.3; `ARCHITECTURE.md` §8).

### Validation layers (schema-relevant)

1. **Zod** at the HTTP boundary (params/query/body/ObjectId); reject unknown fields; no raw `req.body` into Mongo/Mongoose. (AD-10; `ARCHITECTURE.md` §11.)
2. **Mongoose schema validation** as defense in depth: `required`, `enum`, `trim`, `lowercase`, `min`, `max`, `minLength`, `maxLength`, custom validators (e.g. array length = 100, integer-minor-unit check), `match`. (`ARCHITECTURE.md` §7.)
3. **Service-level invariants:** fare exists; seat numbers valid + unique + in-range; atomic claim filter; explicit state-transition filters; operator scope; verified-email check; server recompute. (`ARCHITECTURE.md` §11.)
- Duplicate-key (`E11000`) on unique indexes → mapped to `409`. Mongoose validation → `400`. (`ARCHITECTURE.md` §11.) Errors never leak internals. (Not API contract; noted for integrity.)
- **Passenger-name validation (PENDING A6):** `passengerName` required, non-empty after trim; maximum length only at boundary; **no invented charset/age/gender/ID rules**. Proposed minimum (one name per seat, no age/gender/ID) is **not approved**; no extra passenger fields are designed. `users.fullName` (account) is **separate** from `passengerName` (per seat on a booking). (`design.md` A6; `USER-JOURNEY.md` 2.4.)

### Immutability & no deletion

- **No soft-delete, no cancellation flag, no `archived`.** No cancellation paths exist. (`requirements.md`.) Train create/edit/delete is scoped to the creating operator (own) or admin; **operator departure CRUD remains pending U3**; **departure edit/delete after bookings is PENDING U2** with `ARCHITECTURE.md` AR-8 safe proposal (refuse `departureAt`/`routeId` edits once any booking exists; no departure deletion; no `departure.status`). Not finalized here.
- Booking **seat lines + fare snapshot are immutable** once created. Fare changes never rewrite bookings. Seat holds are cleared/released but seat structure (100 unique numbers) never changes; capacity is never editable. (`ARCHITECTURE.md` §8; `requirements.md`.)
- `emailVerifiedAt`, `tokenHash`, `usedAt`, `expiresAt` set by server only.

### Index management

- `autoIndex: false` in production; indexes built once per environment via `syncIndexes()`; `npm run db:indexes` proposed script name. (AD-14; `ARCHITECTURE.md` §7/§12.) Unique constraints below are **database-enforced**, not just application checks. (Not application code.)
- `timestamps`, casing, and defaults as above; **no TTL index on `bookings`** (holds expire logically, not by document deletion; `ARCHITECTURE.md` §12 note TTL is approximate ~1 min anyway and code re-checks `expiresAt`).

---

## 2. Collections overview

| Collection | Purpose | Key references | Unique constraints | Notable indexes |
|---|---|---|---|---|
| `users` | Accounts; roles; verified email | — | `email` | `role`; `operatorId` lives on `trains`, not here |
| `sessions` | Server-issued auth sessions (supporting; `ARCHITECTURE.md` §5/§7) | `userId → users` | `tokenHash` | TTL `expiresAt`; `userId` |
| `email_verification_tokens` | Hashed single-use email-verification tokens (supporting; `ARCHITECTURE.md` §5/§7) | `userId → users` | `tokenHash` | TTL `expiresAt`; `userId` |
| `routes` | Origin→destination pairs; active flag; carries no fare | — | `(origin, destination)` | `active`; `origin`; `destination` |
| `fares` | One fare per route; integer minor units + currency (supporting; `ARCHITECTURE.md` §7) | `routeId → routes` | `routeId` | — |
| `trains` | Train; unique code; creator-owned; optional single operator | `createdBy → users`; `operatorId → users` (nullable; **PENDING A7**; `users.role=operator`) | `code` | `createdBy`; `operatorId` |
| `departures` | Scheduled dated departure (`schedule`); embeds `seats[100]`; `routeId`,`trainId` | `trainId → trains`; `routeId → routes`; `seats[].bookingId → bookings` (nullable) | `(trainId, departureAt)` | `(routeId, departureAt)`; `seats.bookingId`; `seats.status` (see §23) |
| `bookings` | One passenger booking on one departure; ≥1 seat; fare snapshot; hold `expiresAt`; status | `userId → users`; `departureId → departures`; `seats[].seatNumber` ↔ `departures.seats[].number`; seats reference back via `departure.seats[].bookingId` | none beyond `_id` (duplicate seat prevention is on `departures`, §18) | `(userId, createdAt)`; `(status, expiresAt)`; `(departureId, status)`; `(userId, status)` |
| `payments` | Payment attempts for a booking; provider txn; idempotent | `bookingId → bookings` | `providerTxnId` (and `(provider, providerTxnId)`, see §25) | `bookingId`; `(bookingId, status)`; `status`; `providerTxnId` |

`sessions`, `email_verification_tokens`, `fares` are supporting collections mandated by approved docs; the task's seven core entities map as in §0. No other collections.

---

## 3. `users`

**Purpose.** Accounts for the three roles. Passengers book; operators manage only their assigned trains; admin has full access. Operator↔train assignment lives on `trains.operatorId`, **not** on the user.

### Fields

| Field | BSON type | Required | Validation | Notes |
|---|---|---|---|---|
| `_id` | ObjectId | auto | — | PK |
| `email` | string | yes | `trim`, `lowercase`, non-empty, valid email format, unique | Login id; uniqueness is case-insensitive via lowercase normalization; matching is server-side. |
| `passwordHash` | string | yes | non-empty; **never returned**, **never logged** | `bcryptjs` cost 12 **proposed** (AD-15/AR-5); `design.md` §5 allows **Argon2id** or bcrypt ≥12; final choice **PENDING** (§25). Never store plaintext. |
| `fullName` | string | yes | `trim`, non-empty, max length at boundary | Registration "full name" (`USER-JOURNEY.md` 1.1). Distinct from per-seat `passengerName`. |
| `role` | string enum | yes | `passenger`\|`operator`\|`admin`; default `passenger` on self-registration; admin promotion/assignment (`POST /trains/:id/operator`, `PATCH /users/:id/role`) — exact flow **PENDING U4**; **A11** (first admin seed/env) **pending** | Exactly one role; read from DB per request (role changes effective immediately); `ARCHITECTURE.md` §5. |
| `emailVerifiedAt` | Date (UTC) | optional | `null` until verified; server-set | Mandatory verification **before booking** (`requirements.md`; `ARCHITECTURE.md` `requireVerifiedEmail` booking-only). Unverified login + blocked booking is a **design proposal** (`USER-JOURNEY.md` 1.3; `ARCHITECTURE.md` §5), not a separate approved status; contradiction C-4. No `emailVerified` boolean duplicated; derive from `emailVerifiedAt != null`. |
| `createdAt` / `updatedAt` | Date (UTC) | auto | `timestamps: true` | server-set |

**Not stored on user:** train assignments list (on `trains`); session tokens (`sessions`); verification tokens (`email_verification_tokens`); password-reset tokens (**PENDING A9**, not built); bookings (on `bookings.userId`); operator fare access (operators cannot set fares); any payment data.

### Relationships

- `1 user : N bookings` via `bookings.userId`.
- `1 user : N sessions` via `sessions.userId`.
- `1 user : N email_verification_tokens` via `userId`.
- `0..N trains : 1 operator` via `trains.operatorId → users._id` (**PENDING A7**; proposed one operator per train, nullable; only `role=operator` users are assignable; admin assignment pending U4; operator scope check `departure.trainId → trains.operatorId == caller`; out-of-scope → 404, `ARCHITECTURE.md` §5).
- `1 user : N payments` indirectly through their bookings.

### Unique constraints

- **Unique `email`.** (`ARCHITECTURE.md` §7.)

### Indexes

- `{ email: 1 }` unique.
- `{ role: 1 }`.
- (Operator scope queries join `trains.operatorId`.)
- `_id` PK.

### Example

```json
{
  "_id": "ObjectId('…')",
  "email": "passenger@example.com",
  "passwordHash": "<bcrypt-hash>",
  "fullName": "Rahim Uddin",
  "role": "passenger",
  "emailVerifiedAt": null,
  "createdAt": "2026-11-29T00:00:00.000Z",
  "updatedAt": "2026-11-29T00:00:00.000Z"
}
```

---

## 4. `sessions` (supporting collection; `ARCHITECTURE.md` §5/§7)

**Purpose.** Server-issued, database-backed sessions in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie; **not JWT**; revocable; `ARCHITECTURE.md` **AD-3 proposed** + §5 (not a separate confirmed task entity, but mandated by approved auth model; included for completeness).

### Fields

| Field | BSON type | Required | Validation | Notes |
|---|---|---|---|---|
| `_id` | ObjectId | auto | — | |
| `tokenHash` | string | yes | non-empty; unique | **SHA-256** of a random **256-bit** token; raw token never stored; raw token only in cookie. |
| `userId` | ObjectId (ref `users`) | yes | must reference existing user | |
| `expiresAt` | Date (UTC) | yes | — | **TTL index**; **also checked explicitly in code** (TTL cleanup not exact; `ARCHITECTURE.md` §12). Session lifetime **7 days proposed**, **PENDING AR-4**. |
| `createdAt` | Date (UTC) | auto | `timestamps` | login time; **rotate session on every login**; logout deletes document. |

**Not stored:** raw token; role snapshot (role read live from `users` each request; `ARCHITECTURE.md` §5); IP/UA (not approved; no extra PII). No application code.

### Relationships

- `N sessions : 1 user`. Logout deletes the session. Role changes take effect on next request.

### Unique constraints

- **Unique `tokenHash`.**

### Indexes

- `{ tokenHash: 1 }` unique; **`{ expiresAt: 1 }` TTL (expireAfterSeconds: 0)**; `{ userId: 1 }`. (`ARCHITECTURE.md` §7.)

---

## 5. `email_verification_tokens` (supporting collection; `ARCHITECTURE.md` §5/§7)

**Purpose.** Hashed, single-use, expiring email-verification tokens; mandatory email verification before booking.

### Fields

| Field | BSON type | Required | Validation | Notes |
|---|---|---|---|---|
| `_id` | ObjectId | auto | — | |
| `tokenHash` | string | yes | non-empty; unique | **32 random bytes**, **hashed (SHA-256)**; raw token never stored; sent only in emailed link. (`ARCHITECTURE.md` §5; `design.md` §3.) |
| `userId` | ObjectId (ref `users`) | yes | must reference existing user | |
| `expiresAt` | Date (UTC) | yes | — | **TTL index**; **24-hour expiry proposed** (`ARCHITECTURE.md` §5; `design.md` §3 "24h"; **AR-4 pending**); also checked in code. |
| `usedAt` | Date (UTC) | optional | `null` until consumed; set once | **Single-use:** consumed token rejected; on success set `users.emailVerifiedAt`. "Already used → already verified" state per `USER-JOURNEY.md` 1.2. |
| `createdAt` | Date (UTC) | auto | `timestamps` | resend issues a new token; "invalidates nothing unless a new token is issued" (`ARCHITECTURE.md` §10); resend **rate-limited** (**AR-2 pending**). |

**Not stored:** raw token; password; no PNR. Verification email sent via **Resend**; email-delivery failure doesn't roll back account; no reset tokens here.

### Relationships

- `N tokens : 1 user`. On verify, mark `users.emailVerifiedAt`. Setting `usedAt` + `emailVerifiedAt` is conditional/idempotent (repeat → no-op).

### Unique constraints

- **Unique `tokenHash`.**

### Indexes

- `{ tokenHash: 1 }` unique; **`{ expiresAt: 1 }` TTL**; `{ userId: 1 }`. (`ARCHITECTURE.md` §7.)

> **Password reset (A9) PENDING.** No password-reset token collection or fields are designed. If approved, a separate `password_reset_tokens` collection (hashed, single-use, expiring) would mirror this shape; nothing invented. (`ARCHITECTURE.md` §5; `design.md` §4 marks endpoints "if A9 approved".)

---

## 6. `routes` (Routes; `ARCHITECTURE.md` §7)

**Purpose.** Origin→destination pairs on which trains run; admin-managed; carries **no fare** (see `fares`).

### Fields

| Field | BSON type | Required | Validation | Notes |
|---|---|---|---|---|
| `_id` | ObjectId | auto | — | |
| `origin` | string | yes | `trim`, non-empty, max length at boundary | "source" in UI. **Matching rules PENDING U6** (exact vs partial, case normalization not pinned); no invented normalization. |
| `destination` | string | yes | `trim`, non-empty, max length at boundary | |
| `active` | boolean | yes | default `true` | inactive routes not listed for search; booking re-checks; no cancellation of existing bookings implied. |
| `createdAt` / `updatedAt` | Date (UTC) | auto | `timestamps` | |

**Not stored:** fare (in `fares`); station list; operator; schedule. **No `stations` collection** (see §7 + contradiction C-1). Public `GET /routes` returns active routes; admin-only manage; `GET /departures?routeId=&date=`. Search matching **PENDING U6**.

### Relationships

- `1 route : N departures` (`departures.routeId`).
- `1 route : 0..1 fare` (`fares.routeId`); missing fare → not bookable.
- `1 route : N trains` run it (trains reference route per departure, **not** train↔route stored; a train's routes come from its `departures`).

### Unique constraints

- **Unique `(origin, destination)`.** (`ARCHITECTURE.md` §7.) Duplicate route rejected (`USER-JOURNEY.md` 4.3).

### Indexes

- `{ origin: 1, destination: 1 }` unique; `{ active: 1 }`; `{ origin: 1 }`; `{ destination: 1 }`. (`ARCHITECTURE.md` §7.)

### Example

```json
{ "_id": "ObjectId('…')", "origin": "Dhaka", "destination": "Chittagong", "active": true,
  "createdAt": "2026-11-29T00:00:00.000Z", "updatedAt": "2026-11-29T00:00:00.000Z" }
```

---

## 7. Stations

**There is no `stations` collection in the approved model.** Stations are represented only as the `origin` / `destination` string values on `routes`. No station documents, no station references, no station master data, no station timezones, no platforms, no station ordering/sequence on a route. No `stationId`. (Nothing in `requirements.md`, `design.md`, `USER-JOURNEY.md`, or `ARCHITECTURE.md` defines a station entity; `ARCHITECTURE.md` §7 lists only `routes(origin, destination, active)`.)

The task wording ("Routes and Stations") conflicts with the approved docs. Two ways to satisfy it, **neither invented here**:

- **(A, current approved reading)** station = origin/destination string; no `stations` collection; documented above.
- **(B)** introduce a `stations` collection + `routes.originStationId`/`destinationStationId` references + normalization + matching rules. This is an **architectural change requiring approval** (`AGENTS.md` §2; §11) and is listed as unresolved (§24 C-1; §25).

**Unresolved naming/semantics:** exact station string matching/case rules (**U6**); any station master data — **not specified; not designed**.

---

## 8. `fares` (one fare per route; supporting collection; `ARCHITECTURE.md` §7)

**Purpose.** Admin-set fare per route; source of truth for server-computed booking totals; snapshotted onto bookings. **Operators cannot read/set fares** (`requirements.md` §Roles; `USER-JOURNEY.md` 3.4; `ARCHITECTURE.md` §6). Fare changes apply to **new** bookings only. (finalized #1.)

### Fields

| Field | BSON type | Required | Validation | Notes |
|---|---|---|---|---|
| `_id` | ObjectId | auto | — | |
| `routeId` | ObjectId (ref `routes`) | yes | must reference existing route; **unique** | `1 route : 0..1 fare`. |
| `amountMinor` | integer | yes | integer ≥ 1; no floats; minor units | zero/negative rejected (`USER-JOURNEY.md` 4.3); **no invented price**; no fare → booking blocked. |
| `currency` | string | yes | non-empty; format ISO-4217 3-letter uppercase suggested; **value PENDING A1** | explicit currency; no multi-currency conversion; nothing hardcoded. |
| `createdAt` / `updatedAt` | Date (UTC) | auto | `timestamps` | |

**Not stored:** fare history (snapshots protect bookings; no history collection); operator; effective-from scheduling (not approved; no versioning); per-seat-class fares (no seat classes); per-train or per-departure fares (fare is **per route**; admin `PUT /routes/:id/fare`).

### Relationships

- `1 fare : 1 route`. `bookings` copy `amountMinor` + `currency` into `fareSnapshot` at booking time; `payments.amountMinor` = `bookings.totalMinor`; `payments.currency` = `bookings.currency`.

### Unique constraints

- **Unique `routeId`.**

### Indexes

- `{ routeId: 1 }` unique.

---

## 9. `trains` (`ARCHITECTURE.md` §7)

**Purpose.** A train; unique code; optional single assigned operator. **No capacity field** (fixed 100 per departure); no seat-class field; no fare on train; no `status` (no departure/train cancellation; **A13 proposed pending**; no invented operational status).

### Fields

| Field | BSON type | Required | Validation | Notes |
|---|---|---|---|---|
| `_id` | ObjectId | auto | — | |
| `code` | string | yes | `trim`, non-empty, **unique**; case handling at boundary; max length | duplicate train code rejected (`USER-JOURNEY.md` 4.3). |
| `name` | string | yes | `trim`, non-empty, max length | |
| `operatorId` | ObjectId (ref `users`) \| null | optional | if set, references a `users` doc with `role=operator`; **PENDING A7** | proposed **one operator per train**; nullable; operator-created trains set it to the creator; admin assigns (`POST /trains/:id/operator`; **U4 pending**); no access to fares/users. |
| `createdBy` | ObjectId (ref `users`) | yes | set from the session on create; never client-supplied | ownership root for operator train CRUD: operators read/edit/delete only trains where `createdBy == caller`; admin unrestricted. |
| `createdAt` / `updatedAt` | Date (UTC) | auto | `timestamps` | |

**Not stored:** capacity (fixed 100 per `departure`, not per train); routes list (per `departure`); fares; seat-class info (no seat classes); operator list (single `operatorId`, A7 pending); departure list (on `departures`).

### Relationships

- `1 train : N departures` (`departures.trainId`).
- `1 train : 0..1 operator user` (`operatorId`; A7 pending); departure scope root for RBAC.
- `1 train : 1 creator user` (`createdBy`); operator train-CRUD ownership root.
- Train runs routes only via `departures.routeId`.

### Unique constraints

- **Unique `code`.** (`ARCHITECTURE.md` §7.)

### Indexes

- `{ code: 1 }` unique; `{ createdBy: 1 }`; `{ operatorId: 1 }`. (`ARCHITECTURE.md` §7.)

### Example

```json
{ "_id": "ObjectId('…')", "code": "DHK-CTG-1", "name": "Sylhet Mail", "operatorId": null, "createdBy": "ObjectId('…')",
  "createdAt": "2026-11-29T00:00:00.000Z", "updatedAt": "2026-11-29T00:00:00.000Z" }
```

---

## 10. `departures` (Schedules; `ARCHITECTURE.md` §7–8)

**Purpose.** A **concrete dated scheduled departure**: one `train`, one `route`, one `departureAt` (UTC), and **exactly 100 embedded seats**. In approved docs this is called a `departure`; "schedules" in operator journeys = managing `departures`. **Pending A4:** concrete dated rows vs recurring schedules **not finalized**; **no recurrence engine / no recurrence fields** are designed (proposed default concrete rows, not approved). No separate `schedules` collection.

### Fields

| Field | BSON type | Required | Validation | Notes |
|---|---|---|---|---|
| `_id` | ObjectId | auto | — | referenced by `bookings.departureId`, `payments` (via booking), `seats[].bookingId` target. |
| `trainId` | ObjectId (ref `trains`) | yes | must reference existing train | operator scope: `departure.trainId → trains.operatorId`. |
| `routeId` | ObjectId (ref `routes`) | yes | must reference existing route; route `active`; fare looked up at booking time, **not stored here** | editing `routeId` after any booking **PENDING U2/AR-8**; no invented rule. |
| `departureAt` | Date (UTC) | yes | valid Date; only **future** departures listed/bookable (app filter); no server-local time; duplicate train+time rejected | **unique `(trainId, departureAt)`**; editing `departureAt` after any booking **PENDING U2/AR-8**. |
| `seats` | array of embedded `seat` | yes | **exactly 100**; `number` unique 1..100 **(A5 proposed; cap of 100 binding; format pending confirmation)**; created with departure; no add/remove | see §11. |
| `createdAt` / `updatedAt` | Date (UTC) | auto | `timestamps` | |

**Not stored:** `capacity` (fixed 100); `status` for departure (no cancellation; **A13 proposed pending**; no `CANCELLED`/`POSTPONED`); `fare`; `route` snapshot; recurrence; `scheduleId` parent. Only **future** departures are listed (app-level; not a schema flag). No per-departure seat-class.

### Relationships

- `N departures : 1 train`; `N departures : 1 route`.
- `1 departure : 100 embedded seats`.
- `1 departure : N bookings` (`bookings.departureId`); seats reference bookings via `seats[].bookingId`.
- `1 departure : 0..N payments` transitively (via bookings → payments).
- Operator scope enforced server-side; out-of-scope → 404.

### Unique constraints

- **Unique `(trainId, departureAt)`.** (`ARCHITECTURE.md` §7; `USER-JOURNEY.md` "Duplicate train + time" rejected.)
- (Inside `seats`, `number` uniqueness + length-100 is an app+schema invariant; **MongoDB has no native unique-inside-array index**; guaranteed by construction + atomic updates + validation. See §15 + §18.)

### Indexes

- `{ trainId: 1, departureAt: 1 }` unique; `{ routeId: 1, departureAt: 1 }`; optional `{ 'seats.bookingId': 1 }`; optional `{ 'seats.status': 1 }`. (`ARCHITECTURE.md` §7 + §23 here.) Free-seat counts read the document; lazy expiry uses `bookings` index `(status, expiresAt)`.
- Search uses `{ routeId, departureAt }` (+ future filter; matching **U6**).

### Example (abridged; exactly 100 seats in practice)

```json
{
  "_id": "ObjectId('…')",
  "trainId": "ObjectId('…')",
  "routeId": "ObjectId('…')",
  "departureAt": "2026-12-01T08:00:00.000Z",
  "seats": [
    { "number": 1, "status": "AVAILABLE", "bookingId": null },
    { "number": 2, "status": "BLOCKED",  "bookingId": null },
    { "number": 3, "status": "AVAILABLE", "bookingId": "ObjectId('…booking…')" }
  ],
  "createdAt": "2026-11-29T00:00:00.000Z",
  "updatedAt": "2026-11-29T00:00:00.000Z"
}
```

---

## 11. Embedded `seats` — seat availability (no separate `seats` collection)

Per `ARCHITECTURE.md` **AD-4** + §7–8 + `design.md` §2 (storage superseded): **seats are embedded in each `departure`; no `seats` collection; no `seat_availability` collection; no `seat_holds` collection.** Exactly **100** small subdocuments per departure keeps a multi-seat claim **atomic in one document** and avoids multi-document transactions. ("Seats or seat availability" task wording → this.)

### Embedded seat shape (`_id: false`)

| Field | BSON type | Required | Validation | Notes |
|---|---|---|---|---|
| `number` | integer | yes | **1..100; unique within array; exactly 100 seats; immutable** (**format PENDING A5**; proposed integers 1–100; **cap of 100 binding**; no renumbering; no add/remove) | `ARCHITECTURE.md` §8. |
| `status` | string enum | yes | `AVAILABLE`\|`BLOCKED`; default `AVAILABLE` | no third "sold" status; sold derived from `bookingId`. (Display may show three states available/sold/blocked, `USER-JOURNEY.md` 2.2; **storage has two `status` values + `bookingId`.**) |
| `bookingId` | ObjectId (ref `bookings`) \| null | yes | `null` = not held/sold; else references `bookings._id` currently holding/selling | **free = `status=AVAILABLE` AND `bookingId=null`** (after lazy expiry, §17); set atomically on claim; cleared on release/expiry/failure. Hold expiry **not** duplicated on seat — it lives on `bookings.expiresAt`. |

**No per-seat `passengerName`, no per-seat hold timer, no per-seat price on the `departure`.** Passenger name + price snapshot live on `bookings`. Blocked vs sold: `BLOCKED` + `bookingId=null` = blocked, not sellable; `bookingId!=null` = held/sold; a sold seat can never be blocked (see **Seat blocking** below; `ARCHITECTURE.md` §8). No seat classes/quotas.

### Seat blocking (operator/admin; **PENDING A8**)

- Approved API shape in `design.md` §4 (`POST /departures/:id/seats/:seatNumber/block|unblock`) + `ARCHITECTURE.md` §8; semantic "block/unblock **unsold** seats" is **proposed (A8), not confirmed**; `USER-JOURNEY.md` 3.4 shows blocked state, pending A8.
- **Block:** atomic update `status → BLOCKED` **only where `bookingId = null`**; cannot block sold/held seat; sold seats cannot be blocked or changed. **Unblock:** `→ AVAILABLE` only where `bookingId = null`. Capacity stays 100. Operators may block only own departures; admin any; enforced server-side. **Blocked seats excluded from claims.** Whether a seat can be blocked while held (it cannot per `bookingId=null` filter), and exact CRUD/U3 rights, are pending. No invented rules.

---

## 12. `bookings` (`ARCHITECTURE.md` §7–8)

**Purpose.** One passenger booking on **one** scheduled departure with **≥1 specific seats**; immutable seat + fare snapshot; 10-minute hold via `expiresAt`; explicit status. **No cancellation, no refund fields, no waitlist fields.** Only **`passenger`** users create bookings; operators/admin cannot. (`requirements.md` Booking rules; `ARCHITECTURE.md` §6.)

### Fields

| Field | BSON type | Required | Validation | Notes |
|---|---|---|---|---|
| `_id` | ObjectId | auto | — | booking reference; format **U1/AR-7 pending**; no PNR invented. Generated **before** seat claim so it can be written into `departure.seats[].bookingId` in the same atomic update. |
| `userId` | ObjectId (ref `users`) | yes | must reference existing `role=passenger` user; **booking owned by caller; server-set from session, never client**; verified email required (`EMAIL_NOT_VERIFIED` blocked) | `1 booking : 1 passenger`. |
| `departureId` | ObjectId (ref `departures`) | yes | must reference existing departure; departure must be future + bookable; fare must exist | `1 booking : 1 scheduled departure`. |
| `status` | string enum | yes | `PENDING_PAYMENT`\|`CONFIRMED`\|`EXPIRED`\|`PAYMENT_FAILED`\|`MANUAL_REVIEW`; default `PENDING_PAYMENT`; **explicit transitions only; no arbitrary status writes; conditional updates** (§12 "Booking status lifecycle") | no `CANCELLED`, no `REFUNDED`, no `WAITLISTED`. |
| `seats` | array of embedded `bookingSeat` | yes | **≥1**; `seatNumber` unique within booking; in-range & matching `departure.seats[].number`; immutable snapshot; no empty array | embedded; `_id:false`. |
| `fareSnapshot` | embedded object | yes | immutable; `amountMinorPerSeat` integer ≥1 (naming choice; pinned content "fare snapshot"); `currency` (**A1 pending**); matches `fares` at creation; **snapshot** | later `fares` changes don't alter booking; (naming choice; `ARCHITECTURE.md` §7 "fare snapshot"). |
| `totalMinor` | integer | yes | integer; **`totalMinor = fare × seatCount`, server-computed**; immutable; no floats; no client value | (naming choice mirroring `amountMinor`; `total` + `currency` required in ticket per `USER-JOURNEY.md` 2.6). |
| `currency` | string | yes | matches `fareSnapshot.currency` + `fares.currency` + `payments.currency`; **A1 pending** | explicit; no conversion. |
| `expiresAt` | Date (UTC) | yes | `expiresAt = createdAt + 10 minutes`, server-set; **not TTL; not extended** (no extension rule approved); only meaningful while `PENDING_PAYMENT`; lazy expiry compares `expiresAt <= now` | pinned `ARCHITECTURE.md` §8; 10-min hold **approved constant**, read from approved config, not re-invented; no `holdSeconds` per record. |
| `confirmationEmailSentAt` | Date (UTC) | optional | `null` until confirmation email successfully sent; set once after send; idempotent (repeated callback doesn't resend) | **AD-9**; email failure doesn't roll back `CONFIRMED`. Applies to `CONFIRMED` email. **No field for `MANUAL_REVIEW` notification is pinned** (notification trigger exists `ARCHITECTURE.md` §10; nothing invented; no `notifications` collection). |
| `createdAt` / `updatedAt` | Date (UTC) | auto | `timestamps` | `createdAt` server-set; `expiresAt` derived. History list ordered by `createdAt`. |

**Not stored:** client-supplied price/total/status (ignored); cancellation fields; refund fields; `paymentId` (payments reference booking, §13); operator id; `seatClass`; `pnr`; `manualReview` sub-document (U5 pending; `status` enum + existing fields suffice, §22); `heldUntil` per seat; `idempotencyKey` (no approved field; see §25). No extra passenger fields per seat (**A6 pending**).

### Embedded `bookingSeat` (immutable snapshot; `_id:false`)

| Field | BSON type | Required | Validation | Notes |
|---|---|---|---|---|
| `seatNumber` | integer | yes | matches `departure.seats[].number`; unique in booking; 1..100 (A5 proposed) | request uses `seatNumber` (`design.md` §4); persisted name naming choice. |
| `passengerName` | string | yes | `trim`, non-empty, max length at boundary; **no age/gender/ID added** (**A6 pending**; proposed minimum one name/seat, not approved) | `ARCHITECTURE.md` §7 seat-line snapshot; operator manifest (**A12 pending**) reads it. |
| `priceMinor` | integer | yes | integer; equals `fareSnapshot.amountMinorPerSeat`; immutable | `ARCHITECTURE.md` §7 "price"; integer minor units; naming choice `priceMinor`. |

### Embedded `fareSnapshot` (`_id:false`)

| Field | BSON type | Required | Validation | Notes |
|---|---|---|---|---|
| `amountMinorPerSeat` | integer | yes | integer ≥1; equals `fares.amountMinor` at creation | naming choice; per-seat fare. |
| `currency` | string | yes | matches booking `currency`; **A1 pending** | |

### Booking status lifecycle (state machine)

`bookings.status` transitions are **explicit and validated; no arbitrary status writes; conditional single-document updates only** (`AGENTS.md` §7; `ARCHITECTURE.md` §8/§9; `design.md` §3). Enum: `PENDING_PAYMENT | CONFIRMED | EXPIRED | PAYMENT_FAILED | MANUAL_REVIEW`. No `CANCELLED`, no `REFUNDED`, no `WAITLISTED`. Only **A2 + A3** are resolved; other edge orderings below follow `ARCHITECTURE.md` §9 + lazy-expiry ordering; nothing invented.

```
create ──► PENDING_PAYMENT ──(verified payment + hold active + seats held; payment PAID first)──► CONFIRMED
                │
                ├─(expiresAt <= now, lazy, conditional)───────────────► EXPIRED ──(late verified payment; seats not held)──► MANUAL_REVIEW
                │
                ├─(verified payment failure; seats released)──────────► PAYMENT_FAILED
                │
                └─(verified payment but hold expired / seats lost)───► MANUAL_REVIEW
```

- **Initial:** `PENDING_PAYMENT`; `expiresAt = createdAt + 10 min`; hold active while `expiresAt > now` and `status=PENDING_PAYMENT`.
- **→ `CONFIRMED`:** `PENDING_PAYMENT → CONFIRMED` conditional on `status=PENDING_PAYMENT`, `expiresAt > now`, and **all requested seats still `bookingId == this booking`**; **payment already `PAID`**; repeated callbacks no-op. No auto-confirm on expiry. (`ARCHITECTURE.md` §9; `design.md` §3.)
- **→ `EXPIRED`:** `PENDING_PAYMENT → EXPIRED` conditional on `status=PENDING_PAYMENT` + `expiresAt <= now`, **lazy only** (§17); **seats released**; cannot race `CONFIRMED`. 
- **→ `PAYMENT_FAILED`:** verified payment failure; conditional; **seats released**; no confirm. Exact ordering vs `EXPIRED` when failure arrives after expiry **not pinned** (§25). Unverified/unknown failure callback changes nothing (`ARCHITECTURE.md` §9).
- **→ `MANUAL_REVIEW`:** payment **verified** but booking already `EXPIRED` or **seats no longer held** (released/re-taken); from `PENDING_PAYMENT` or `EXPIRED`; **payment `PAID`**; **no seat re-assignment**; **no automatic refund**; notify passenger (§22). 
- **Terminal in current schema:** `CONFIRMED`, `PAYMENT_FAILED`, `MANUAL_REVIEW` (and `EXPIRED` except `EXPIRED → MANUAL_REVIEW`). **No transitions out of `MANUAL_REVIEW` pinned; resolution `U5` pending; no `resolved*` fields; no cancellation/refund** (§22).
- **Seats on transition:** `CONFIRMED` keeps `bookingId`; `EXPIRED`/`PAYMENT_FAILED` clear `bookingId` (release, §17); `MANUAL_REVIEW` leaves `departure.seats` untouched (not re-claimed). Immutable `bookings.seats[]` snapshot unaffected. 
- **`PAYMENT_FAILED` vs `EXPIRED`, `MANUAL_REVIEW` ordering vs verified-failure, `MANUAL_REVIEW`-out transitions: not pinned** (§25); safe defaults above follow `ARCHITECTURE.md` §9 (safe outcome `MANUAL_REVIEW`, never auto-confirm, never auto-refund).

### Relationships

- `N bookings : 1 user`; `N bookings : 1 departure`.
- `1 booking : N payments` (`payments.bookingId`; payment retry `POST /bookings/:id/payments`; §19–21). No reverse `paymentId` on booking.
- `1 booking : 0..N seats` holding it back-referenced from `departure.seats[].bookingId = booking._id`.
- Booking seat numbers ↔ `departure.seats[].number`.
- `booking.currency/totalMinor/fareSnapshot` ↔ `fares`; `payments.amountMinor/currency` ↔ `bookings.totalMinor/currency`.
- Ownership: passenger sees own (`userId == caller`, else 404); operator sees only a **manifest** for own departures (**A12 pending**; no fare access); admin sees all. (`ARCHITECTURE.md` §5.)

### Unique constraints

- **None on `bookings` itself.** Duplicate-seat prevention is enforced on `departures` atomically (§18), not by a booking unique index. No unique `(departureId, seatNumber)` cross-collection index exists. `_id` PK only. (No invented idempotency-key uniqueness; see §25.)

### Indexes

- `{ userId: 1, createdAt: -1 }` (`(userId, createdAt)`; own history newest first; `USER-JOURNEY.md` 2.7).
- `{ status: 1, expiresAt: 1 }` (`(status, expiresAt)`; **lazy expiry scan** `PENDING_PAYMENT` + `expiresAt <= now`; §17; **not TTL**).
- `{ departureId: 1, status: 1 }` (`(departureId, status)`; conflict checks; admin; capacity; MANUAL_REVIEW queries by departure).
- `{ userId: 1, status: 1 }` (`(userId, status)`; filter own bookings; **not approved in `ARCHITECTURE.md` §7 but harmless; optional** — listed separately from approved minimum). Approved baseline is the three above.
- `_id` PK.
- **MANUAL_REVIEW admin query** uses `{ status: MANUAL_REVIEW }` via `(status, expiresAt)`/`(status, …)`; no extra collection. Filtering rules **U6/U7 pending**.

### Example

```json
{
  "_id": "ObjectId('…booking…')",
  "userId": "ObjectId('…user…')",
  "departureId": "ObjectId('…departure…')",
  "status": "PENDING_PAYMENT",
  "seats": [
    { "seatNumber": 5, "passengerName": "Fatema Khatun", "priceMinor": 50000 },
    { "seatNumber": 6, "passengerName": "Karim Ahmed",  "priceMinor": 50000 }
  ],
  "fareSnapshot": { "amountMinorPerSeat": 50000, "currency": "BDT" },
  "totalMinor": 100000,
  "currency": "BDT",
  "expiresAt": "2026-12-01T07:50:00.000Z",
  "confirmationEmailSentAt": null,
  "createdAt": "2026-12-01T07:40:00.000Z",
  "updatedAt": "2026-12-01T07:40:00.000Z"
}
```

> `currency: "BDT"` in examples illustrates `design.md` A1's **proposed** value; **A1 is not confirmed**. `priceMinor`/`totalMinor` numbers are illustrative; no fare value is invented as a rule — fares come from admin-set `fares.amountMinor`. `expiresAt = createdAt + 10min`.

---

## 13. `payments` (`ARCHITECTURE.md` §7, §9)

**Purpose.** Payment **attempts** for a booking; provider transaction; integer minor units + currency; server-verified; **idempotent & replay-safe**; no raw payment payloads; no refund data. **No cancellation/refund fields.**

### Fields

| Field | BSON type | Required | Validation | Notes |
|---|---|---|---|---|
| `_id` | ObjectId | auto | — | |
| `bookingId` | ObjectId (ref `bookings`) | yes | must reference existing booking; **not unique** (multiple attempts; retry) | `N payments : 1 booking`. No reverse ref on booking. |
| `provider` | string | yes | `sslcommerz`; provider-agnostic field (AD-7 replaceable provider interface); not trusted from client | no other provider approved. |
| `providerTxnId` | string | yes | non-empty; **unique**; server-generated unique transaction id sent to provider as SSLCommerz `tran_id`; echoed back; verified server-side; **unknown ids rejected**; never accepted from browser as proof | pinned `ARCHITECTURE.md` §7/§9 `providerTxnId` + `tran_id`; §25 on provider-side ids (`val_id`/`sessionkey`/`bank_tran_id`) storage. Unique key makes IPN **replay-safe**. |
| `amountMinor` | integer | yes | integer; **equals `bookings.totalMinor`**; **verified against provider + stored booking**; no floats; no client amount | minor units; no partial amounts invented. |
| `currency` | string | yes | **equals `bookings.currency`**; **verified against provider**; **A1 pending** | explicit; no conversion. |
| `status` | string enum | yes | `INITIATED`\|`PAID`\|`PAYMENT_FAILED`; default `INITIATED`; **conditional transitions; `PAID` idempotent**; no `REFUNDED`, no `CANCELLED`, no `MANUAL_REVIEW` on payment (`MANUAL_REVIEW` is a **booking** status; paid-after-expiry payment stays `PAID`, §22); provider raw status not trusted; provider-status mapping **not fully pinned** (C-5/§25) | pinned `INITIATED`,`PAID`; `PAYMENT_FAILED`; admin shows `PENDING`/`INITIATED` vs `PAID` (`USER-JOURNEY.md` 4.5; C-5). |
| `createdAt` / `updatedAt` | Date (UTC) | auto | `timestamps` | no pinned `verifiedAt`/`paidAt` field; adding one would be a schema choice not a rule — **not added** (minimal; §25). |

**Not stored:** card data, CVV, full gateway payloads, provider secrets, raw IPN bodies, bank details, refund info, `amount` floats, client-supplied status. (`AGENTS.md` §6–7; `ARCHITECTURE.md` §11; no PII/payment logging.) SSLCommerz/Resend keys are server-only env. (Not schema.)

### Relationships

- `N payments : 1 booking`. Payment amount/currency mirror booking total. Admin opens booking → payment record (`USER-JOURNEY.md` 4.5); admin "Payments" view = read `payments`. Provider (SSLCommerz) is external source; server re-verifies (`ARCHITECTURE.md` §9; AD-8). No `orders` collection; booking is the order.

### Unique constraints

- **Unique `providerTxnId`.** (`ARCHITECTURE.md` §7/§9; AD-8.) Optionally `(provider, providerTxnId)` unique — see §25; pinned minimum is `providerTxnId`.
- `bookingId` **not** unique (multiple attempts).

### Indexes

- `{ providerTxnId: 1 }` unique; `{ bookingId: 1 }`; `{ bookingId: 1, status: 1 }`; `{ status: 1 }`; `_id` PK. (`ARCHITECTURE.md` §7 pins unique `providerTxnId` + `bookingId`; rest harmless.)

### Example

```json
{
  "_id": "ObjectId('…')",
  "bookingId": "ObjectId('…booking…')",
  "provider": "sslcommerz",
  "providerTxnId": "txn-<unique-server-generated>",
  "amountMinor": 100000,
  "currency": "BDT",
  "status": "INITIATED",
  "createdAt": "2026-12-01T07:40:00.000Z",
  "updatedAt": "2026-12-01T07:40:00.000Z"
}
```

---

## 14. Reference / relationship summary

```
users (passenger) 1 ──< N bookings.userId
users (operator)  1 ──< N trains.createdBy             (train CRUD ownership)
users (operator)  1 ──< N trains.operatorId            (PENDING A7; departure scope)
bookings          N ──1 departures.departureId
bookings          N ──1 users.userId
departures        N ──1 trains.trainId
departures        N ──1 routes.routeId
routes            1 ──< N departures
routes            1 ──0..1 fares.routeId
trains            1 ──< N departures
bookings          1 ──< N payments.bookingId
bookings.seats[]  ─── ↔ departure.seats[]  (seatNumber ↔ number; back-ref departure.seats[].bookingId → bookings._id)
sessions          N ──1 users.userId
email_verification_tokens N ──1 users.userId
```

- **Cardinality pinned:** `1 booking : 1 departure`, `1 booking : 1 user`, `1 booking : 1..100 seats`, `N bookings : 1 departure`, `N payments : 1 booking`, `1 route : 0..1 fare`, `1 route : N departures`, `1 train : N departures`, `0..N trains : 1 operator`, `1 departure : 100 seats`. No multi-leg. No shared seat across departures. No seat class.
- **Cross-references are not enforced by MongoDB**; uniqueness + atomic update + application invariants enforce integrity (`AGENTS.md` §7; `ARCHITECTURE.md` §3).

---

## 15. The 100-seat limit per scheduled departure

**Confirmed:** **Max 100 seats per scheduled departure. Fixed. No dynamic capacity. One seat class.** (`requirements.md` §Constraints #2, #3, finalized #2; `AGENTS.md` §0/§7; `ARCHITECTURE.md` §0/§8; cannot be raised without explicit approval.)

How it works in schema:

1. **Exactly 100 embedded seats** are created **atomically with the `departure` document**: `number` `1..100` unique, `status=AVAILABLE`, `bookingId=null`. (**A5** numbering format proposed, pending; cap binding.) There is **no `capacity` field**; capacity is neither per-train nor configurable; `seats.length === 100` is an invariant; schema-level custom validation; **no API to add/remove seats**; operators **cannot change capacity** (`USER-JOURNEY.md` 3.4; `ARCHITECTURE.md` §8). Seat count inside the array can't oversell because structure is fixed.
2. **Sellable count** = seats with `status=AVAILABLE AND bookingId=null` **after lazy expiry** (§17). `BLOCKED` and held/sold seats are not sellable. `GET /departures` returns **fare + free-seat count**; `GET /departures/:id` returns seat map (number + status). Not real-time; server re-checks at booking (`USER-JOURNEY.md` 2.2).
3. **No per-person cap**; a passenger may hold any number subject to availability; **no per-booking cap**; no waitlist when full (`requirements.md`).
4. **A seat can be sold at most once per departure**, enforced by the database + atomic update (§18), independent of count.
5. **Blocked unsold seats** (§11, **A8 pending**) count against 100 but are not sellable; they don't create extra seats.

---

## 16. The 10-minute temporary seat hold

**Confirmed (finalized #9; `AGENTS.md` §7; `ARCHITECTURE.md` §8; `design.md` §3):** **Seats are reserved atomically when the booking is created and held for 10 minutes. Expired holds are released lazily; no cron.** A2 resolved.

**Mechanics in schema:**

- On `POST /bookings` (authenticated, **email-verified** passenger; `requireVerifiedEmail`): server re-checks availability, loads route fare, computes `totalMinor`, inserts `PENDING_PAYMENT` booking with `expiresAt = serverNow + 10 minutes`, then **atomically claims all requested seats** in one `findOneAndUpdate` on the `departure`. (`ARCHITECTURE.md` §8; `design.md` §3.)
- **Atomic claim filter (single document; not read-then-write):** target `_id` = departure; **no requested seat** `number ∈ requested` has `status != AVAILABLE` or `bookingId != null`. **Update:** `seats.$[s].bookingId = booking._id` with `arrayFilters` on requested numbers (`s.number ∈ requested`). **All-or-nothing**; no partial claim. If no document matches → at least one seat taken → **delete just-created pending booking** → **409 `SEAT_UNAVAILABLE`.** (`ARCHITECTURE.md` §8; `design.md` §3.) No application code here; this documents semantics.
- **Hold ownership** = `bookingId` on each seat; **hold expiry** = `bookings.expiresAt`; **no separate `seat_holds` collection; no per-seat timer; no TTL on seats.**
- **Before any availability read / claim / payment confirmation, lazy expiry for relevant pending bookings runs** (§17/§18): an expired-but-not-yet-released hold still has `bookingId` set, and MongoDB **cannot** join `bookings` inside an `arrayFilter` on `departures`, so release must precede claiming. (`ARCHITECTURE.md` §8/§12 + logic.)
- **10 minutes is an approved constant** (not a schema field); **no hold-extension, no renewal, no cron** is approved; `expiresAt` not extended by payment retry (`design.md` §4 retry; no rule invented). **No `MANUAL_REVIEW` trigger from hold length alone** — only from payment-after-expiry rules (§22).
- **Creation ordering** (`ARCHITECTURE.md` §8): insert pending booking → claim seats → create `Payment(INITIATED)` → return SSLCommerz redirect. If claim fails → delete pending booking + 409. **If the process dies between insert and claim, the booking holds no seats and expires harmlessly.** If it dies after claim before payment initiation, seats are released by lazy expiry at `expiresAt`. (Compensation; no transaction required, §19.)

---

## 17. Lazy expiry & seat release (no cron)

**Confirmed (`ARCHITECTURE.md` §8 + §0 AD-13; `design.md` §3; `requirements.md` finalized #9):** **Pending bookings past `expiresAt` are marked `EXPIRED` and their seats released lazily on availability reads and payment callbacks. No cron job. No background worker. No TTL on `bookings`.** `ARCHITECTURE.md` §12: TTL is approximate; code always re-checks `expiresAt`; **holds are not implemented via TTL deletion.**

**Two-step, idempotent, conditional sequence (per expired booking):**

1. **Expire booking atomically:** `findOneAndUpdate` filter `{ _id, status: PENDING_PAYMENT, expiresAt <= now }` → `status = EXPIRED`. **Conditional `status: PENDING_PAYMENT`** so it **cannot race a payment confirmation**; if the booking was just `CONFIRMED`, no-op. `updatedAt` set. (`ARCHITECTURE.md` §8.)
2. **Release seats atomically (separate update on `departures`):** clear `bookingId` → `null` **where `seats.bookingId == expiredBooking._id`** on `departureId`. Does **not** touch `status` (a seat's `BLOCKED` can't coexist with `bookingId`; a held seat is `AVAILABLE`+`bookingId`; clearing `bookingId` restores `AVAILABLE` iff not `BLOCKED`; **sold seats are not released** because `CONFIRMED` bookings don't expire; `EXPIRED`/`PAYMENT_FAILED` seats are not `CONFIRMED`-owned). **Release is idempotent** — clearing an already-`null` `bookingId` is harmless; re-running is safe. (`ARCHITECTURE.md` §8.)

**When run (lazy triggers only):** before computing free-seat counts / seat map; before attempting a seat claim; on payment callbacks/IPN for that booking; `GET /bookings/:id` re-evaluates; `POST /bookings/:id/payments` re-checks. Candidate scan uses index `(status, expiresAt)`. **Nothing runs in background.** (`ARCHITECTURE.md` §8; `design.md` §3.)

**`PAYMENT_FAILED` seats released** the same way (verified failure; §21); `MANUAL_REVIEW` does **not** re-claim or re-assign seats (§22).

**TTL indexes are NOT used for seat holds or booking expiry.** TTL is used **only** for `sessions.expiresAt` and `email_verification_tokens.expiresAt` (auth housekeeping, `ARCHITECTURE.md` §7/§12), and even then code re-checks `expiresAt`. **No document is auto-deleted.**

---

## 18. Duplicate seat booking prevention

**Confirmed:** **A seat can be sold at most once per departure; duplicate bookings prevented in the database.** (`requirements.md` finalized #3; `AGENTS.md` §7; `ARCHITECTURE.md` §8.) Mechanisms:

1. **Single-document atomicity.** MongoDB guarantees atomic single-document writes. The whole **multi-seat claim is one `findOneAndUpdate`** on one `departure`; two concurrent requests cannot both match; **exactly one wins; loser gets no match → 409; nothing partially claimed.** **No read-then-write check; no in-memory lock; no optimistic `__v` reliance as sole guard; no cross-document `UNIQUE` on seat needed.** (`ARCHITECTURE.md` §8; AD-5.)
2. **Claim filter re-checks availability atomically at write time** (not from a prior read): no requested seat `status != AVAILABLE` or `bookingId != null`. Stale seat-map reads can't cause overselling; `409 SEAT_UNAVAILABLE` + refreshed map. (`USER-JOURNEY.md` 2.4/2.5; `design.md`.)
3. **Fixed structure:** exactly 100 unique `number`s per departure; no seat creation/deletion; `bookingId` points to at most one booking; release only clears `bookingId`. A seat can't exist in two departures; seats aren't a separate collection, so no duplicate seat documents.
4. **Double-submit / repeated submit → one booking.** Second atomic claim for the same seats finds them `bookingId != null` → 409; the loser's pending booking is removed; **no duplicate seat, no duplicate charge**; payment idempotency separate (§19–21); `DUPLICATE_REQUEST` 409 exists in API (`design.md` §4; `USER-JOURNEY.md` 5); **no invented idempotency-key field** (§25). (`USER-JOURNEY.md` 5 "Double-click / repeated submit".)
5. **No native unique-inside-array** in MongoDB; `number` uniqueness inside `seats`, and `seatNumber` uniqueness inside booking `seats`, are app + construction + validation invariants. **Seat-sold-once is still fully DB-enforced** via the atomic single-doc update (not a schema index). **Concurrency tests** required (`AGENTS.md` §8).
6. **Operator blocking can't override sold seats:** block/unblock atomic `bookingId = null` filter; sold/held seats can't be blocked. (§11.)
7. **Lazy expiry ordering** prevents an expired hold from permanently squatting a seat and prevents expiry racing confirmation. (§17.)

---

## 19. MongoDB transactions (where supported)

**Approved stance (not inventing):** this schema is designed so **transactions are not required for correctness**; prefer **atomic single-document updates + unique indexes + conditional filters + idempotency + compensation**. (`AGENTS.md` §7: "use transactions only where a multi-document write must be all-or-nothing"; `ARCHITECTURE.md` **AD-5**: no multi-document transaction for booking; §9: no multi-document transaction required for payment; §3.)

**Are transactions supported here?** MongoDB **multi-document transactions** require a **replica set** (MongoDB ≥4.0) or sharded cluster; **MongoDB Atlas clusters run as replica sets, so transactions ARE supported on Atlas.** **Standalone** `mongod` (e.g. a bare local `mongo:7`, `ARCHITECTURE.md` §12) does **not** support them. Because the approved design avoids requiring transactions, standalone local works; **if transactions are ever added, local/test envs must run a replica set.** Not a schema constraint; no transaction is required by current docs. No application code. (Mongoose uses `session` + `withTransaction`; not specified in approved docs.)

**Where multi-document writes would need all-or-nothing (and currently use compensation/ordering, not transactions):**

| Flow | Documents touched | Approved approach today | Transaction option (not currently required) |
|---|---|---|---|
| Booking creation | `bookings` insert + `departures` seat claim + `payments` insert | order + claim filter + **delete pending on claim failure** + **lazy expiry** ("if process dies, expires harmlessly"; `ARCHITECTURE.md` §8) | `withTransaction` wrapping insert + claim + payment; still keep claim filter; **no read-then-write** |
| Lazy expiry | `bookings` EXPIRED + `departures` release seats | conditional expire + idempotent release; re-runnable (`ARCHITECTURE.md` §8) | optional `withTransaction`; idempotent re-run already safe; release order matters |
| Payment confirm | `payments` PAID + `bookings` CONFIRMED | **payment PAID first**, then **conditional** `PENDING_PAYMENT→CONFIRMED`; loser → `MANUAL_REVIEW` (safe); repeated callback no-op (`ARCHITECTURE.md` §9 AD-8; `design.md` §3) | `ARCHITECTURE.md` §9: **if one is added later, it must wrap payment + booking updates together** |
| Verified-failure release | `bookings` `PAYMENT_FAILED` + `departures` release seats | conditional update + idempotent release | optional; conditional + idempotent already safe |
| `MANUAL_REVIEW` | `bookings` status + `payments` PAID (already set) | **payment marked PAID before booking update; safe outcome** (`ARCHITECTURE.md` §9) | optional wrap; nothing extra stored (§22) |
| Block/unblock seat | `departures` only | **single-document atomic** update | not needed |

**Explicitly NOT a transaction:** seat claim (single doc); fare snapshot read + total compute + booking insert (fare can't change atomically with another collection; no approved lock; total computed server-side; fare-at-booking-time semantics; pending fares editing interplay U2/not pinned); email send (after DB commit; not transactional; AD-9; no outbox); SSLCommerz/Resend external calls (never inside a Mongo transaction; verify provider separately; external services aren't transactional).

**Invariant:** transactions (if used) must not replace conditional filters or idempotency; external provider calls stay outside; **no read-then-write reliance**. No schema change needed for transactions. (No app code.)

---

## 20. Payment ↔ booking relationship

**Confirmed:** separate `payments` collection; `N payments : 1 booking`; **no cancellation/refund**; **SSLCommerz sandbox + replaceable provider interface** (`requirements.md` #4; AD-7 implementation pending); **payment status verified server-side; never trust client/URL/IPN alone.** (`ARCHITECTURE.md` §9; `requirements.md` #4; `AGENTS.md` §7; `design.md` §3.)

- **`bookings` owns money facts:** `totalMinor`, `currency`, `fareSnapshot`, seat lines. **`payments.amountMinor/currency` mirror `bookings.totalMinor/currency`.** Booking total is server-computed; **any client-supplied amount ignored.**
- **`payments.bookingId → bookings._id`; no `booking.paymentId`.** One booking may have multiple attempts (retry `POST /bookings/:id/payments` for a still-`PENDING_PAYMENT` booking; each attempt = new `payments` doc with **unique new `providerTxnId`**; booking remains `PENDING_PAYMENT`; **hold `expiresAt` unaffected**; nothing invented about whether prior `INITIATED` attempts are marked on retry — **unresolved**, §25; no invented `attemptNumber`). 
- **Flow** (`ARCHITECTURE.md` §9; `design.md` §3): create pending booking + hold → server amount → **unique `tran_id` → `Payment(INITIATED)`** → SSLCommerz `initiate` → redirect. **IPN `POST /payments/sslcommerz/ipn`** (form-urlencoded) + browser `GET .../success|fail|cancel`. **Never confirm from query params.** **Look up payment by `providerTxnId`; reject unknown.** **Server calls SSLCommerz validation API; verify status + amount + currency + transaction id vs stored.** (`PaymentProvider.verify` interface; no trusting return URL.) **Browser `/fail`/`/cancel` security note:** must not release another user's seats; require owner session **or** verify with provider; unverifiable failure changes nothing. (`ARCHITECTURE.md` §9.)
- **Payment provider** field `provider`; SSLCommerz credentials server-only; no payment payloads stored. 
- **Email after commit** (`confirmationEmailSentAt`, AD-9; `ARCHITECTURE.md` §10); email failure doesn't un-confirm. 
- **Full details** in §21.

---

## 21. Payment statuses & idempotency

### Payment status lifecycle (`payments.status`)

`INITIATED` → **`PAID`** (provider-verified; **idempotent**; repeated callbacks no-op) | **`PAYMENT_FAILED`** (verified failure; release seats; booking `PAYMENT_FAILED`; §12 lifecycle; §17 release; unverified/unknown failure callback changes **nothing**, `ARCHITECTURE.md` §9). **Conditional transitions only.** No `REFUNDED`, no `CANCELLED`, no `MANUAL_REVIEW` on payment, no `PENDING`-distinct-from-`INITIATED` second state pinned (admin *display* shows `PENDING`/`INITIATED`; contradiction C-5; §25). **Payment `PAID` + booking `MANUAL_REVIEW` is a valid combination** (§22). 

### Booking interaction & ordering (`ARCHITECTURE.md` §9; `design.md` §3)

1. Never confirm from client/URL/IPN alone; server re-verifies provider. 2. Look up `providerTxnId`; reject unknown. 3. Check **amount + currency + transaction id** vs stored + provider. 4. **Mark payment `PAID` first** (unique `providerTxnId`; conditional). 5. **Then conditional booking update `PENDING_PAYMENT → CONFIRMED`** only if **unexpired** (`expiresAt > now`) **and seats still held** (`departure.seats[].bookingId == booking._id` for all requested); **run lazy expiry first**. 6. If payment valid but booking **`EXPIRED`** or **seats no longer held** → **`MANUAL_REVIEW`** (§22). 7. **Race with expiry:** expiry conditional can't race confirm; **if booking update loses, safe outcome is `MANUAL_REVIEW`**, never auto-confirm. 8. **Repeated callbacks idempotent** (already `PAID`/`CONFIRMED` → no-op; no duplicate email). 9. **Verified failure** → `PAYMENT_FAILED` + release seats; booking `PAYMENT_FAILED`. 10. **`PAYMENT_FAILED` vs `EXPIRED` ordering when failure arrives after expiry** — not pinned in approved docs (§25); both release seats; conditional updates keep consistent; no invented rule.

### Idempotency & replay-safety (schema support)

- **Unique `providerTxnId`.** **Conditional status filters**, not blind writes. **`PAID` re-apply no-op.** **`CONFIRMED` re-callback no-op.** **Payment callbacks lazily expire.** **No transaction required** (§19; could wrap later). **Unknown `tran_id` rejected.** **No invented idempotency-key collection.** **`confirmationEmailSentAt`** prevents duplicate confirmation email. **Seat release idempotent.** (`ARCHITECTURE.md` §9; `AGENTS.md` §7/§8; `design.md` §5.) Idempotency tests required. (No app code.)

---

## 22. `MANUAL_REVIEW` storage

**Confirmed (finalized #10; `AGENTS.md` §7; `ARCHITECTURE.md` §9; `design.md` §3; `USER-JOURNEY.md` 2.5/2.6/4.5):** if payment is **verified** but **hold expired** / **seats no longer held** (booking already `EXPIRED`, seats released, or seats re-taken), booking becomes **`MANUAL_REVIEW`; passenger notified; no alternative seat assigned; no automatic refund; no automatic confirm; no seat promised; nothing re-invented.** 

**How it's stored in schema:**

- **On `bookings`:** `status = MANUAL_REVIEW`. Nothing else required. **Seat `bookingId` back-references for this booking are NOT retained** (seats were released at expiry and may be `bookingId=null` or held by another booking; this booking keeps only its immutable `seats[]` snapshot of requested `seatNumber`+`passengerName`+`priceMinor`; **no seat is re-assigned**; seat is not re-claimed; **`departure.seats` unchanged by this transition**). `expiresAt` remains in past; `confirmationEmailSentAt` stays null (confirmation email not sent; a **review-notice** email trigger exists, `ARCHITECTURE.md` §10; **no pinned notification field; no `notifications` collection**; nothing invented). `totalMinor`/`fareSnapshot`/`currency` unchanged.
- **On `payments`:** **`status = PAID`** — payment **was verified**! `MANUAL_REVIEW` is **not** a payment status; **no `REFUNDED`**; no automatic refund; manual refund, if any, **outside the app** (`requirements.md`; `USER-JOURNEY.md` 4.5). Payment `PAID` + booking `MANUAL_REVIEW` coexist. **No separate `manual_review` collection; no extra field required by approved docs** (U5 pending; §25).
- **How cases are found:** index `(status, …)`; admin `GET /bookings` filter `status=MANUAL_REVIEW`; **admin identifies paid-but-not-confirmable** (`USER-JOURNEY.md` 4.5; `ARCHITECTURE.md` §10). **No automatic resolution.** 
- **Transitions in:** `PENDING_PAYMENT → MANUAL_REVIEW` (payment verified while still pending but unexpired-check/seat-check fails) **and `EXPIRED → MANUAL_REVIEW`** (`design.md` §3 step 8; `ARCHITECTURE.md` §9 rule 7; payment marked `PAID` first; `EXPIRED` booking + late payment). **No transitions out of `MANUAL_REVIEW` are specified**; exact admin resolution actions **PENDING U5**; **no `resolvedAt`/`resolvedBy` field is added** (not approved; `AGENTS.md` §3); terminal in current schema. **No cancellation/refund added.**
- **MANUAL_REVIEW trigger wording:** `requirements.md` #10 / `AGENTS.md` phrase "paid after expiry **and seat unavailable**"; `design.md` §3 / `ARCHITECTURE.md` §9 phrase "booking **already `EXPIRED`** or seats **released / no longer held**"; **confirmed hold-active + seats-held requirement** (`requirements.md` Booking rules; `ARCHITECTURE.md` §9). Safe reading: lazy expiry runs first; then valid payment + `EXPIRED`/seats-not-held → `MANUAL_REVIEW`. Precise precedence vs `PAYMENT_FAILED` ordering not pinned (contradiction C-6; §25); schema stores outcome regardless. 
- **Notification:** passenger notified (email + UI `MANUAL_REVIEW` page; no ticket); **no automatic refund; no alternative seat.** (`ARCHITECTURE.md` §9/§10; `USER-JOURNEY.md` 2.5/2.6.)

---

## 23. Index strategy summary

**Database-enforced uniqueness + atomic update are the integrity core.** Approved baseline (`ARCHITECTURE.md` §7) + §14; `autoIndex:false` in prod + one-off `syncIndexes()` (`npm run db:indexes`, proposed; `ARCHITECTURE.md` §7/§12).

| Collection | Unique | Other indexes | TTL |
|---|---|---|---|
| `users` | `email` | `role` | — |
| `sessions` | `tokenHash` | `userId`, `expiresAt` | **`expiresAt`** |
| `email_verification_tokens` | `tokenHash` | `userId`, `expiresAt` | **`expiresAt`** |
| `routes` | `(origin, destination)` | `active`, `origin`, `destination` | — |
| `fares` | `routeId` | — | — |
| `trains` | `code` | `createdBy`, `operatorId` | — |
| `departures` | `(trainId, departureAt)` | `(routeId, departureAt)`, `seats.bookingId`, `seats.status` | — |
| `bookings` | (`_id`) | `(userId, createdAt)`, `(status, expiresAt)`, `(departureId, status)`, `(userId, status)`, `status` | **not TTL** |
| `payments` | `providerTxnId` (+ `(provider, providerTxnId)` opt) | `bookingId`, `(bookingId, status)`, `status` | — |

**No TTL on `bookings`, `departures`, `payments`** (no auto-deletion; holds are logical). **No unique-inside-array** (seat numbering invariant by construction + atomic op). **Seat-sold-once enforced by atomic single-doc update, not an index.** No index on `bookings.seats.seatNumber` needed for correctness. **Not** "read-then-write". (No app code; index creation command proposed by docs, not built.)

---

## 24. Contradictions found in existing documentation

Cross-checking the five required docs + `AGENTS.md`. (Not recreating docs; citing sources. `ARCHITECTURE.md` §1 already tracks **C-2** seats-embedded vs separate `Seat`, **C-3** UUID vs `ObjectId`, **C-4** PostgreSQL→Mongo wording; those are recorded as resolved there; restated + extended here. **`ARCHITECTURE.md` §1 uses its own `C-*` numbering; this document's §24 numbering is separate.**) **No contradiction is silently resolved; pending items are not treated as approved.**

| ID | Contradiction | Sources | Status / how this doc reads it |
|---|---|---|---|
| C-1 | Task wording says "Routes and **Stations**" + "**Schedules**" + "**Seats or seat availability**", but approved model has **no `stations` collection**, names it **`departures`** not `schedules`, and **embeds seats** (no `seats` collection). | task; `ARCHITECTURE.md` §7/§8 (AD-4, C-2); `design.md` §2; `requirements.md` | **Mapped** in §0/§7. No invented `stations`/`schedules`/`seats`. **Option B (stations collection) needs approval.** |
| C-2 | Role casing: `requirements.md` says lowercase `passenger`/`operator`/`admin`; `USER-JOURNEY.md` writes `OPERATOR`, `ADMIN`, `Passenger`/`Operator`/`Admin`, but also lowercase `passenger`/`operator`/`admin`. | `requirements.md` §Roles (binding); `USER-JOURNEY.md` §3.1 `OPERATOR`, §4.1 `ADMIN`, §0 titles `Passenger`/`Operator`/`Admin`, plus lowercase `passenger`/`operator`/`admin` elsewhere (§1.3, §4.2) | **lowercase wins** (`requirements.md` source-of-truth). Reported. |
| C-3 | Storage history + identifier type: `design.md` §2 historical **PostgreSQL/Prisma** + separate `Seat`, now says §2/§5 **superseded**; **UUID** wording appears in committed `USER-JOURNEY.md` **U1** and **not in current `design.md`**; `ARCHITECTURE.md` §1 C-3 attributes "UUID identifiers" to `design.md`, which currently contains no UUID. `ARCHITECTURE.md` confirms **MongoDB Atlas + Mongoose**, **ObjectId** (24-hex), seats embedded. | `design.md` §2; `USER-JOURNEY.md` U1 (+ §6; **uncommitted working-tree edits change "UUID"→"raw database ID"**); `ARCHITECTURE.md` §1 C-3/C-2/C-4 + §14; `requirements.md` #7; `AGENTS.md` §0 | **MongoDB + Mongoose; ObjectId**; historical content not applied; `ARCHITECTURE.md`'s C-3 attribution to `design.md` is slightly inaccurate (reported). Booking-reference format **U1/AR-7 pending**; no PNR. |
| C-4 | Unverified-login: `requirements.md` mandatory verification before booking; `USER-JOURNEY.md`/`ARCHITECTURE.md` say unverified **may log in, booking blocked**, but label it a **design proposal**, not approved; verification mandatory before booking (approved). | `requirements.md`; `USER-JOURNEY.md` 1.3; `ARCHITECTURE.md` §5/§6 | booking requires verified; login policy proposal not promoted; no `emailVerified` boolean duplicated. |
| C-5 | `PAYMENT_FAILED` ambiguous target: `design.md` §3 step 9 "mark `PAYMENT_FAILED`"; `ARCHITECTURE.md` §9 rule 6 "mark `PAYMENT_FAILED`"; `USER-JOURNEY.md` says **booking** `PAYMENT_FAILED`; payment status uses `INITIATED`/`PAID`. | `design.md`; `ARCHITECTURE.md`; `USER-JOURNEY.md` 2.5 | **booking `PAYMENT_FAILED`** + separate **payment `PAYMENT_FAILED`** modeled; whether payment-level `PAYMENT_FAILED` is always paired with booking-level, and exact provider-status mapping, **unresolved** (§25). No invented `REFUNDED`. |
| C-6 | `MANUAL_REVIEW` trigger phrasing differs: `requirements.md` #10 "paid after expiry **and seat unavailable**"; `AGENTS.md` "after hold expires **and seat unavailable**"; `design.md` §3 "booking **already `EXPIRED`** **or** seats **released**"; `ARCHITECTURE.md` §9 "booking **`EXPIRED`** **or** seats **no longer held**". | `requirements.md`; `AGENTS.md`; `design.md`; `ARCHITECTURE.md` | reconciled by lazy-expiry ordering + **hold-active + seats-held** requirement; stored as `MANUAL_REVIEW`; exact `PAYMENT_FAILED` ordering **unresolved**; `MANUAL_REVIEW` resolution **U5 pending**. Not invented. |
| C-7 | `MANUAL_REVIEW` resolution unspecified + admin can't refund/cancel in app; manual refund outside app; **U5**. | `USER-JOURNEY.md` U5/4.5; `ARCHITECTURE.md`; `requirements.md` | no extra fields/collection; no transitions out; flagged unresolved. |
| C-8 | Password hashing: `design.md` §5 "Argon2id **or** bcrypt cost ≥12"; `ARCHITECTURE.md` **AD-15/AR-5** propose `bcryptjs` cost 12 (pending). | `design.md`; `ARCHITECTURE.md` | both hashed; **bcryptjs choice pending**; no plaintext; never logged. |
| C-9 | Seat blocking semantic **A8** proposed ("block/unblock unsold") vs journey showing `BLOCKED` state + block/unblock endpoints; not confirmed. | `design.md` A8; `USER-JOURNEY.md` 3.4; `ARCHITECTURE.md` §8; `design.md` §4 | `BLOCKED` status + atomic `bookingId=null` modeled; **A8 confirmation pending**. |
| C-10 | **A4** recurring vs concrete departures; task says "**Schedules**". | `design.md` A4; `ARCHITECTURE.md`; `USER-JOURNEY.md` | `departures` concrete dated; **no recurrence**; **A4 pending**. |
| C-11 | Seat numbering **A5** proposed integers 1–100 vs cap-100 binding; task says "seat availability". | `design.md` A5; `ARCHITECTURE.md` §8; `requirements.md` | `number` 1..100; **A5 format pending**; cap-100 binding. |
| C-12 | Passenger fields **A6** proposed one `passengerName`, no age/gender/ID; not approved. | `design.md` A6; `USER-JOURNEY.md` 2.4 | `passengerName` required; **no extras; A6 pending**. |
| C-13 | Operator assignment **A7** proposed one operator/train nullable vs not finalized; **U4** operator account provisioning pending. Operator-created trains are approved by product direction and set `operatorId = createdBy`. | `design.md` A7; `USER-JOURNEY.md` U4; `ARCHITECTURE.md` | `trains.operatorId` nullable; `createdBy` required; **A7/U4 pending**. |
| C-14 | Departure edit/delete after bookings **U2/AR-8** unspecified; A13 departure cancellation proposed + pending vs hard non-goal **ticket** cancellation. | `USER-JOURNEY.md` U2; `ARCHITECTURE.md` AR-8/A13; `requirements.md` | safe proposal noted; **no `departure.status`**; **not invented**. |
| C-15 | **A1** currency + money-unit name proposed **BDT + poisha**; integer-minor-units + explicit currency confirmed; value not. | `design.md` A1; `AGENTS.md` §7; `ARCHITECTURE.md` §7 | integer minor units + `currency`; **value pending**; nothing hardcoded; examples use `BDT` marked illustrative. |
| C-16 | **A10** timezone: proposed `Asia/Dhaka` display + UTC storage vs not confirmed. | `design.md` A10; `ARCHITECTURE.md` §7 | **UTC storage confirmed**; display/search tz **pending**; no tz field. |
| C-17 | Approval status: `ARCHITECTURE.md` says **partially approved**, `AD-*` proposed needing sign-off, `AR-*` pending; `design.md` says nothing approved until §1 signed off; `AGENTS.md` says pending business decisions **ask, never guess**. | `ARCHITECTURE.md` §0/§14; `design.md` §1/§6; `AGENTS.md` §0/§3 | **confirmed §0/§7 + pinned names used**; pendings **flagged**, not decided; **no invented rules.** |
| C-18 | `design.md` §2 says seats embedded + storage "approved" while `ARCHITECTURE.md` marks **AD-4** pending sign-off; `design.md` says its storage section superseded by `ARCHITECTURE.md`. | `design.md` §2; `ARCHITECTURE.md` AD-4/§7 | **embedding used** per §7 + confirmed §0; **AD-4 confirmation pending.** |

**Net:** the **storage platform is settled** (MongoDB Atlas + Mongoose; no SQL/Prisma); **core integrity rules are settled** (100 seats; atomic claim; 10-min hold; lazy release; no cron; `MANUAL_REVIEW`; no cancellation/refunds/waitlists/seat-classes; fare snapshot; server-only money). **Everything in §25 is pending and must be confirmed; nothing there is filled with a guess.**

---

## 25. Unresolved decisions (pending; NOT decided here)

Per `AGENTS.md` §0/§3, `requirements.md` §"Remaining ambiguities" + finalized list, `design.md` §1, `USER-JOURNEY.md` §6, `ARCHITECTURE.md` §0 + §14, contradiction report §24. **Existing IDs are referenced, not recreated.** **Only A2 + A3 are resolved.** **No default is adopted as approved; no invented business rule.** Schema items flagged "proposed"/"pending" depend on these; confirm before implementation. (`AGENTS.md` §11 approval gates.)

### Schema-blocking / schema-shaping pendings

| ID | Unresolved | Schema impact | Proposed-in-docs default (NOT approved) |
|---|---|---|---|
| **A1** | **Currency + money-unit name.** Integer-minor-units + explicit `currency` is confirmed; **value** not. | `currency` value everywhere; `fares`, `bookings`, `payments`, `fareSnapshot`; SSLCommerz currency. | BDT + poisha (`design.md`). |
| **A4** | **Concrete dated departures vs recurring schedules.** | `departures` shape; recurrence fields. | concrete rows; no recurrence. |
| **A5** | **Seat numbering format.** cap-100 binding; `number` 1..100 + `seatNumber`. | seat `number`; booking `seatNumber`. | integers 1–100. |
| **A6** | **Passenger fields per seat.** | booking seat-line fields. | one `passengerName`; no age/gender/ID. |
| **A7** | **One operator per train?** | `trains.operatorId` cardinality. | one; nullable. |
| **A8** | **"Manage seat availability" meaning.** | `BLOCKED` semantics; block/unblock rules. | block/unblock unsold. |
| **A9** | **Password reset in scope?** | reset tokens; nothing built. | minimal email reset (not built). |
| **A10** | **Timezone for departures.** | display/search; UTC storage confirmed. | UTC store; `Asia/Dhaka`. |
| **A11** | **First admin creation.** | none in schema. | seed/env. |
| **A12** | **Operator manifest access / passenger names.** | no schema; scoping. | read-only manifest own departures. |
| **A13** | **Departure cancellation** (≠ ticket cancellation; ticket cancellation is hard non-goal). | no `departure.status`. | out of scope. |
| **A2** | **Resolved** 10-minute hold. | `expiresAt`. | — |
| **A3** | **Resolved** paid-after-expiry → `MANUAL_REVIEW`. | booking status. | — |

### Journey / UX pendings (schema-light; confirm before relying on fields)

| ID | Unresolved | Schema impact |
|---|---|---|
| **U1** | Digital ticket format + **booking reference** (raw id vs PNR vs human-readable; committed docs say UUID, current working-tree `USER-JOURNEY.md` says raw database ID). | no PNR added; `_id` ObjectId; confirmation content; **AR-7**. |
| **U2** | May a **departure with confirmed bookings** be edited/deleted? | edit rules on `departureAt`/`routeId`; no deletion; no snapshot-on-booking beyond current; **AR-8**. |
| **U3** | Exact **operator CRUD** rights on schedules. | operator scope; no schema. |
| **U4** | Admin **creates** operators vs **promotes** users. | `role`; `operatorId`. |
| (pending, `USER-JOURNEY.md` §4.2) | **Removing the last admin** — blocked? no rule specified; must be decided. | role-change guard; no schema; **not invented**. |
| **U5** | **`MANUAL_REVIEW` admin resolution** actions; manual refund outside app; **"mark resolved"**. | no `resolved*` fields; no transitions out; no refund schema. |
| **U6** | **Search matching** + filter rules. | `routes` matching; departure filtering; no schema. |
| **U7** | **Booking-history** status coverage. | `(userId, createdAt)`; `(userId, status)`. |
| **U8** | Post-payment landing page. | no schema. |

### Architecture proposals pending sign-off (not business rules; schema chosen to fit confirmed §7)

`ARCHITECTURE.md` §0 **AD-1…AD-15** and §14 **AR-1…AR-8** remain proposals; my schema uses confirmed §5/§7 details. Notably: **AD-3** opaque db sessions (§5; `sessions`), **AD-4** embedded seats (§7; §11 here; conflicts with `design.md` §2 claim of approval, C-18), **AD-5** no multi-doc txn for booking, **AD-6** fare snapshot, **AD-8** idempotent payment + unique `providerTxnId`, **AD-9** `confirmationEmailSentAt`, **AD-13** lazy expiry no cron, **AD-14** `autoIndex` off + `syncIndexes`, **AD-15/AR-5** `bcryptjs` vs Argon2id (§25), **AR-2** rate-limit mechanism (**no `rate_limits` collection approved**; nothing added), **AR-4** session/token lifetimes (7d session; 24h token **proposed**; nothing hardcoded), **AR-7** booking reference, **AR-8** departure edits. **AD-7/AD-10/AD-11/AD-12** (provider, Zod+Mongoose, error envelope, domains), **AD-1/AD-2** (monorepo/REST) don't change schema. **AD-9 no-outbox** confirmed reading.

### Schema-level open questions discovered while designing (not invented; flagged)

- **Payment status vocabulary:** `INITIATED`/`PAID` pinned; `PAYMENT_FAILED`; admin *display* `PENDING`/`INITIATED`; **exact provider-status mapping** + whether payment-level `PAYMENT_FAILED` always co-occurs with booking-level `PAYMENT_FAILED` **not fully pinned** (C-5).
- **`providerTxnId` scope:** pinned unique + lookup `tran_id` + server-generated unique; **provider-side ids** (SSLCommerz `val_id`/`sessionkey`/`bank_tran_id`) storage **not pinned**; no full payloads stored. Confirm against provider API + contract. (Not invented.)
- **Payment retry semantics:** retry creates new `INITIATED` attempt + new `tran_id`; **handling of prior `INITIATED` attempts** + `attemptNumber` **not pinned**; hold `expiresAt` unaffected; no invented field.
- **`PAYMENT_FAILED` vs `EXPIRED` ordering** when a verified failure arrives after expiry; both release seats; conditional updates keep consistent; **not pinned**.
- **`MANUAL_REVIEW` notification persistence** (`confirmationEmailSentAt` pinned for confirmation only); **no field added**.
- **`MANUAL_REVIEW` transitions out** + `resolved*` fields: **not pinned; none added (U5).**
- **Stations collection:** task wording vs approved model; **none added; needs approval (C-1).**
- **`booking.idempotencyKey` / repeated-submit key:** no approved field; relies on atomic claim + payment idempotency; **`DUPLICATE_REQUEST` 409** exists; **not added**.
- **Role string normalization** beyond lowercase roles + email lowercase: not pinned (C-2).
- **Passenger-name validation** details (max length, allowed chars) beyond required + trim: **not pinned (A6); no invented rules.**
- **Station/route name normalization** + matching (**U6**): not pinned.
- **Route `active`/train/fare interactions** on search + booking edge cases beyond noted: partly pinned (fare missing → blocked; active routes; future only); rest not invented.
- **Password-hashing algorithm** (`bcryptjs` vs Argon2id; AD-15/AR-5) **not finalized**; both satisfy "hashed."
- **Verification-token TTL value** (24h proposed; AR-4); **session TTL** (7d proposed; AR-4); TTL approximate + code checks.
- **`confirmationEmailSentAt`-style tracking for `MANUAL_REVIEW` email**, verification resend, etc.: not pinned beyond above.
- **Provider interface shape, rate limiting (AR-2), first admin (A11/U4), operator manifest (A12), exact operator CRUD (U3), filtering (U6/U7), admin MANUAL_REVIEW flow (U5):** no schema invented.
- Anything **not listed** in `requirements.md` §"Booking rules" / finalized table is **unspecified → ask** (`AGENTS.md` §3; `requirements.md` §"Remaining ambiguities").

---

## 26. Mongoose implementation notes (documentation only; NO application code)

Not code; constraints the eventual Mongoose layer must honor (`ARCHITECTURE.md` §7/§11):

- **Schema:** `mongoose.Schema` with `timestamps: true`, explicit `collection`, model-registration guard (`mongoose.models.X ?? mongoose.model(...)`); `autoIndex:false` prod + `syncIndexes()`; `bufferCommands:false`; cached connection. `_id:false` on embedded `seats`/`seats[]`.
- **Types:** strings `trim`; email `lowercase`; `enum`; `Number` + **integer** validator for money + `number`; `Date`; `ObjectId` refs; **no `any`.** No raw `req.body` into queries (`AGENTS.md` §5–6).
- **Validation:** required/enum/min/max/`match` + custom (length-100; integer; uniqueness-inside-array is app; **seat claim remains atomic DB op**). `fullDocument`/re-fetch as needed. No Mongoose `pre` hook as sole concurrency guard; rely on atomic `findOneAndUpdate` filters.
- **Atomic ops:** `findOneAndUpdate` with `arrayFilters`, `$set`, `$elemMatch`-style `$not`, `new:true`, conditional filters; conditional status transitions; `E11000`→409. No read-then-write. No multi-doc txn required; optional `session.withTransaction`. No app code here.
- **No invented indexes/business rules**; no cancellation/refund/waitlist hooks; no seat-class fields; no recurrence; no multi-leg; nothing for `MANUAL_REVIEW` resolution beyond `status`; no migration written (`AGENTS.md` §4/§11; no code requested).

---

## 27. What is intentionally NOT modeled

No cancellation; no refunds (auto or manual in-app); no refund dashboard; no waitlist; no seat classes/quotas/fare classes; no per-person/per-booking caps; no loyalty/discounts/promo codes; no multi-leg; no real-time seat maps; no recurring schedules (pending A4); no departure cancellation (pending A13); no `stations` collection (C-1); no `schedules` collection; no separate `seats` collection; no `seat_holds` collection; no `notifications`/`outbox`; no `rate_limits` (AR-2); no `audit`; no `password_reset_tokens` (A9); no `carts`; no `orders` separate from `bookings`; no `pnr`; no `MANUAL_REVIEW` collection; no `refunded`/`cancelled` states; no dynamic capacity; no `__v`-based concurrency as sole guard; no `fare` history; no `multi-currency` conversion; no extra passenger fields (A6); no multi-operator trains (A7 pending); no `departure.status`. **Operators** can never touch fares/users/other trains; **only admin** sets fares/routes/trains/roles/operator assignment; **no public admin registration** (A11). **Only SSLCommerz** approved today (AD-7). (`requirements.md`; `AGENTS.md`; `ARCHITECTURE.md`.)

---

## 28. Verification

This is a documentation-only task; **no application code, no package installation, no migration, no database operation.** Nothing to run. Per `AGENTS.md` §10, if no check scripts exist, say so: **no `package.json`, no `lint`/`typecheck`/`test`/`build`, no Mongo connection in this repo** (only `AGENTS.md` + `docs/`); **no checks executed.** Consistency was verified by re-reading all five source docs + `AGENTS.md`, grepping for `MANUAL_REVIEW`/`PAYMENT_FAILED`/`PENDING_PAYMENT`/`station`/`schedule`, and cross-checking `ARCHITECTURE.md` §7 collection table + §8 seat shape + §9 payment rules against this document. **Pending `A*`/`U*`/`AD-*`/`AR-*`/`C-*` items are reported (§24–25), not silently resolved.**
