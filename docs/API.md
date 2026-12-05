# API Contract — Railway Ticket Booking (REST)

Status: **API design document**. No application code exists yet; this document specifies the contract only. It does **not** implement endpoints, write code, or install packages.

## 0. Scope, sources, and status

### Source-of-truth ordering (per `AGENTS.md` §0/§1)

1. `docs/requirements.md` — approved scope, roles, constraints, finalized decisions (**binding**).
2. `docs/USER-JOURNEY.md` — role journeys, states, pending U-items (not approved until confirmed).
3. `docs/ARCHITECTURE.md` — confirmed stack + system design + security boundaries; **AD-*** are proposals; **AR-*** pending.
4. `docs/design.md` — API contract + business-flow notes; **its §4 REST contract in `docs/design.md` is the baseline** ("remains the baseline", `ARCHITECTURE.md` §1/§4); storage §2 + deployment §5 **superseded** by `ARCHITECTURE.md`.
5. `docs/DATABASE.md` — approved MongoDB Atlas + Mongoose schema (`DATABASE.md`); this API reflects it.
6. `AGENTS.md` — rules: **never trust client prices/payment status; recompute server-side; server-only authority; no cancellation/refunds/waitlists/seat-classes; no invented rules; pending items asked, not guessed; no app code.**

### What this document is

- A **complete REST API contract** for the MVP, organized into the 12 requested modules.
- Baseline endpoints are taken from `docs/design.md` §4 and `ARCHITECTURE.md`; nothing approved is removed; **nothing new about business rules is invented**.
- Where approved docs do **not pin** an exact path/payload/code, this document says so explicitly (**UNRESOLVED / proposed-not-approved / pending**) rather than inventing it (see §21, and contradiction report §22). Per `AGENTS.md` §3/§11, those need confirmation; **altering the public API contract requires approval**.
- **Not produced:** application code, database migrations, package installs, generated clients.

### Binding scope (restated, not extended)

- **Stack:** Next.js + TS frontend; **Node.js + Express + TypeScript** API; **MongoDB Atlas + Mongoose**; **SSLCommerz** (sandbox first, **replaceable provider**, `requirements.md` #4, AD-7); **Resend**; Vercel. (`ARCHITECTURE.md` §0; `requirements.md` #4–7.)
- **Roles:** exactly **`passenger`**, **`operator`**, **`admin`** (lowercase); one role per user; **enforced server-side on every request**; operator **train scope** = only trains where `train.createdBy == caller` (operator-created trains also set `operatorId = caller`); **departure scope** remains `train.operatorId == caller`. (`requirements.md` §Roles; `ARCHITECTURE.md` §5/§6.) [Contradiction note: `USER-JOURNEY.md` uses `OPERATOR`/`ADMIN`; lowercase wins.]
- **Passenger** may act only on own bookings; out-of-scope/unknown → **404** (not 403) to avoid leaking existence. (`ARCHITECTURE.md` §5.)
- **Operator** can't read/set fares, manage users, change capacity, or touch other operators' trains. (`requirements.md` §Roles; `USER-JOURNEY.md` 3.4.)
- **Admin** full access (routes, trains, fares, departures, users/roles, operator assignments, booking/payment monitoring). (`requirements.md` §Roles; `USER-JOURNEY.md` §4.)
- **Max 100 seats per scheduled departure; one seat class; no dynamic capacity; no per-person/per-booking cap.** (`requirements.md`.)
- **No cancellation; no automatic refunds; no refund dashboard; no waitlist; no seat classes/quotas; no multi-leg; no real-time seat maps; no promo/discounts; no PNR/QR invented.** (`requirements.md` §"Out of scope"; `AGENTS.md`.)
- **Booking confirmed only after server verifies payment with SSLCommerz AND seat hold still active.** (`requirements.md` Booking rules; `ARCHITECTURE.md` §9.)
- **Fare per route, admin-set; integer minor units; `total = fare × seatCount`, server-computed; fare snapshotted; client-supplied amounts/status ignored; no fare → booking blocked.** (finalized #1; `AGENTS.md` §7.)
- **Seat hold: atomic claim at booking creation; 10 minutes; released lazily; no cron.** (finalized #9; `ARCHITECTURE.md` §8.)
- **Paid after expiry + seat unavailable → `MANUAL_REVIEW`; notify; no alternative seat; no automatic refund.** (finalized #10; `ARCHITECTURE.md` §9.)
- **Only A2 (10-min hold) + A3 (`MANUAL_REVIEW`) are resolved;** all `A1,A4–A13`, `U1–U8`, `AD-*`, `AR-*`, `AR-2`, `C-*` remain **pending** unless explicitly approved. (`design.md` §1; `USER-JOURNEY.md` §6; `ARCHITECTURE.md` §14; `DATABASE.md` §24–25.)

### Request to "Route and Station Management" (module 4) note

Approved model has **`routes`, not `stations`.** There is **no `stations` collection** and **no station endpoints**; a station is just `origin`/`destination`. Adding station management is an **architectural change requiring approval**. (`DATABASE.md` §7 C-1; `ARCHITECTURE.md` §7.) Module 4 below covers **routes** + pending station question.

### Request to "Schedule Management" (module 5) note

Approved name is **`departures`, not `schedules`.** Concrete dated departures; **recurring schedules pending A4**; no recurrence endpoints. (`design.md` A4; `DATABASE.md`.) Module 5 below covers **departures**.

---

## 1. API naming conventions

- **Protocol:** REST over **HTTPS**; **JSON only**; base path **`/api`**. No GraphQL/tRPC. (`ARCHITECTURE.md` AD-2; `design.md` §4.) Content-Type `application/json`; IPN uses `application/x-www-form-urlencoded`. (`ARCHITECTURE.md` §12.)
- **URLs:** **plural resource nouns**, **kebab-case** path segments; **lowercase**. e.g. `/api/auth`, `/api/users`, `/api/trains`, `/api/routes`, `/api/departures`, `/api/bookings`, `/api/payments`, `/api/email-verification-tokens` (internal). Collections match `DATABASE.md` (`users`,`trains`,`routes`,`fares`,`departures`,`bookings`,`payments`,`sessions`,`email_verification_tokens`). **No `/schedules`, `/stations`, `/seats`, `/cancellations`, `/refunds`, `/waitlist`, `/seat-classes`.** Seat actions are nested under departure: `/api/departures/:id/seats/:seatNumber/...`.
- **Resource identifiers:** `:id` path param = **MongoDB ObjectId (24-hex)**; invalid ObjectId → **400**. `:seatNumber` integer. Booking-reference format (exposed id vs human-readable) **PENDING U1 + AR-7**; internal `_id` is ObjectId. (`DATABASE.md`; `ARCHITECTURE.md` C-3.)
- **JSON fields:** **camelCase** (matches `DATABASE.md`). Request bodies reject unknown fields; server-only fields are ignored/rejected; **no raw `req.body` into Mongo queries** (operator-injection safe). (`ARCHITECTURE.md` §11; AD-10.)
- **Enums:** strings **UPPERCASE** for booking/payment/seat statuses; **roles lowercase**. Booking: `PENDING_PAYMENT|CONFIRMED|EXPIRED|PAYMENT_FAILED|MANUAL_REVIEW`. Payment: `INITIATED|PAID|PAYMENT_FAILED`. Seat: `AVAILABLE|BLOCKED` (+ derived sold; no third status). (`DATABASE.md`.) [Payment-vocabulary caveats §15 + §21.]
- **Money:** integer **minor units**, no floats, explicit `currency`; names `amountMinor`, `totalMinor`, `fareSnapshot`, `priceMinor`; **currency value PENDING A1** (BDT+poisha proposed, not approved; don't hardcode); **all prices server-computed**. (`AGENTS.md` §7; `DATABASE.md`.)
- **Time:** **ISO-8601 UTC** strings (`...Z`); `departureAt`, `expiresAt`, `createdAt`, `updatedAt`, `emailVerifiedAt`; no server-local time; display/search timezone **PENDING A10**. (`AGENTS.md` §7.)
- **Lists:** `{ data, meta }`. **Pagination `?page=1&limit=20`, max `limit=100`.** **Filtering** documented per endpoint; exact matching/filter rules **PENDING U6/U7**. (`design.md` §4.)
- **Idempotency:** safe GETs; repeated callbacks/submits idempotent; `DUPLICATE_REQUEST` 409; **no invented `Idempotency-Key` header field** (not pinned). (`ARCHITECTURE.md` §9; `DATABASE.md`.)
- **Server authority:** never trust client `status`, `paymentStatus`, `price`, `total`, `fare`, `amount`, `currency`, `seat status`, `role`, `userId`; **identity from session**; **recompute price + availability at booking**; **verify payment server-side.** (`AGENTS.md` §7.)

### Consistent response format

**Success (single):** `200 OK` / `201 Created` / `204 No Content` body = resource JSON, or `{ "data": ... }`. **Success (list):**

```json
{ "data": [ /* items */ ],
  "meta": { "page": 1, "limit": 20, "total": 0, "totalPages": 0 } }
```

- List `meta` shape beyond `page/limit` not pinned; `page/limit` pinned. 
- **No wrapping of secrets/PII;** `passwordHash`, session token, raw verification token, full payment payloads never returned. **`passwordHash` never in responses.** (`AGENTS.md` §6–7; `DATABASE.md`.)
- **`createdAt`/`updatedAt`** included; outputs honest (no fake confirmation; `UNCONFIRMED` bookings shown with real status). (`USER-JOURNEY.md` 2.6.)

### Consistent error format

One envelope (`design.md` §4; `ARCHITECTURE.md` §11 AD-11):

```json
{ "error": { "code": "SEAT_UNAVAILABLE", "message": "human readable", "details": [] } }
```

- `details` optional; `message` safe; **no stack traces, no Mongo errors, no internal IDs, no secrets/PII**; log request id + safe cause server-side. (`ARCHITECTURE.md` §11.)
- **Validation errors** `400 VALIDATION_ERROR` with field-level `details` (field + rule). 

### Error codes (pinned + flagged)

| HTTP | Code | Meaning | Source |
|---|---|---|---|
| 400 | `VALIDATION_ERROR` | malformed/invalid input; unknown fields; invalid ObjectId; Mongoose validation; unknown/invalid email-token | pinned + `ARCHITECTURE.md` §11 |
| 401 | `UNAUTHENTICATED` | missing/invalid/expired session | pinned |
| 403 | `FORBIDDEN` | role/scope denied (not out-of-scope→that's 404) | pinned |
| 403 | `EMAIL_NOT_VERIFIED` | booking requires verified email | pinned |
| 404 | `NOT_FOUND` | unknown resource OR hidden by scope/ownership | pinned + `ARCHITECTURE.md` §5 |
| 409 | `SEAT_UNAVAILABLE` | seat taken/blocked/held; claim failed; no partial claim | pinned + `ARCHITECTURE.md` §8 |
| 409 | `BOOKING_EXPIRED` | hold expired for payment/confirmation; booking not `PENDING_PAYMENT` | pinned (exact usage not fully pinned §19) |
| 409 | `DUPLICATE_REQUEST` | duplicate submit; duplicate unique resource; replayed already-handled request | pinned + `ARCHITECTURE.md` §11 (duplicate key→409) |
| 429 | `RATE_LIMITED` | throttled | pinned code; **mechanism PENDING AR-2**; don't claim rate limiting exists |
| 500 | `INTERNAL_ERROR` | unexpected; no internals | pinned + `ARCHITECTURE.md` §11 |
| 409 | `FARE_NOT_SET` *(name not pinned)* | no `fares` for route; booking blocked; no invented price | rule pinned (`USER-JOURNEY.md` 4.3); **code name UNRESOLVED** |
| 409 | `DUPLICATE_ROUTE`/`DUPLICATE_TRAIN`/`DUPLICATE_DEPARTURE` *(names not pinned)* | unique violation | rule pinned; **code names UNRESOLVED** (use `DUPLICATE_REQUEST`/duplicate-key→409) |
| 403/409 | `MANUAL_REVIEW` *(not an HTTP error)* | `MANUAL_REVIEW` is a **booking status**, not an error code | `ARCHITECTURE.md` §9 |

**Fare-not-set** uses no invented price; **no `FARE_NOT_SET` requirement is business rule, only blocking**; exact code unresolved.

### Authentication transport (cross-cutting)

- **Server-issued sessions** (`sessions` collection); opaque **random 256-bit** token in cookie; **only SHA-256 hash stored**; **`HttpOnly`, `Secure`, `SameSite=Lax`** cookie; **`credentials: "include"`**; session **rotated on login**; **logout deletes session**; **`expiresAt` checked in code**; **role read live per request**; **not JWT**. Session TTL **7d proposed**, **PENDING AR-4**. (`ARCHITECTURE.md` §5; AD-3; `DATABASE.md`.)
- **Middleware chain:** `requireAuth` → `requireVerifiedEmail` (booking only) → `requireRole(...)` → resource **scope** check; scope uses server-loaded resource; **hidden UI is not control**. (`ARCHITECTURE.md` §5.)
- **CSRF:** **SameSite=Lax + Origin check** on **all state-changing** requests. (`design.md` §4; `ARCHITECTURE.md` §11.)
- **CORS:** exact web origin; credentials; no wildcard; same-site custom domains preferred; same-origin proxy fallback; **AR-1 pending**. (`ARCHITECTURE.md` §4; §11.) Public **read** endpoints still CORS-correct; **public payment callbacks** don't use cookies for trust. 
- **Secrets server-only**; only `NEXT_PUBLIC_API_URL` public. (`ARCHITECTURE.md` §11.)

### Validation rules (applied to every endpoint)

1. **Zod** at boundary (params/query/body/ObjectId); reject unknown fields. 2. **Mongoose** schema validation second layer. 3. **Service invariants** (fare exists; seats belong; transitions allowed; operator scope; verified email; server recompute; no arbitrary status writes; conditional atomic update). (`ARCHITECTURE.md` §11; AD-10; `DATABASE.md`.) Field-specific rules are per endpoint + per collection in `DATABASE.md`. **Treat all external input + provider responses as untrusted.** (`AGENTS.md` §6–7.)

### Rate limiting (PENDING AR-2)

- **Intended targets** (not yet guaranteed): **login, register, resend-verification, booking creation**; also resend-verification; `429 RATE_LIMITED`. (`design.md` §5; `ARCHITECTURE.md` §10; `USER-JOURNEY.md`.) 
- **Mechanism NOT pinned**; no in-memory (serverless); no Redis; **Mongo-backed fixed-window** proposed; Vercel protections; **do not claim rate limiting exists until implemented.** (`ARCHITECTURE.md` §11 AR-2.) No `rate_limits` collection approved. (`DATABASE.md`.)

---

## 2. Module 1 — Authentication

All under `/api/auth`. Public unless noted. Mandatory **email verification before booking**. (`requirements.md` #6; `ARCHITECTURE.md` §5.) Unverified login + blocked booking is a **design proposal, not approved** (C-4).

### POST /api/auth/register
- **Purpose:** create **unverified `passenger`** account; send verification email (Resend). No public admin registration; operator/admin creation pending U4/A11.
- **Auth:** public. **Role:** creates `passenger` only.
- **Request body:** `{ fullName: string (required, trim, non-empty, max length), email: string (required, valid, trim, lowercase, unique), password: string (required, policy; min length; **not returned/stored plaintext**; hashed) }`. Unknown fields rejected. **Password policy details not pinned** (`USER-JOURNEY.md` "weak password"; **proposed bcryptjs cost12 / Argon2id pending**).
- **Success:** `201` `{ data: { id, email, fullName, role, emailVerifiedAt: null, createdAt } }`. `passwordHash` never returned. 
- **Side effects:** hashed **single-use 32-byte verification token** (store **SHA-256 hash**; **24h proposed**; `email_verification_tokens`); Resend verify email. **Email delivery failure doesn't roll back account; resend available.** (`ARCHITECTURE.md` §5/§10.)
- **Errors:** `400 VALIDATION_ERROR`; `409 DUPLICATE_REQUEST` (email already registered; exact duplicate code unresolved; pinned generic + duplicate key→409); `429 RATE_LIMITED`; `500 INTERNAL_ERROR`. Success message "check your email". 
- **Validation:** email format + lowercase + trim + unique; fullName non-empty; password required (strength not invented).

### POST /api/auth/verify-email
- **Purpose:** consume verification token; set `users.emailVerifiedAt`.
- **Auth:** public. 
- **Request body:** `{ token: string (required, non-empty) }`. (Token hashed server-side; raw never stored.)
- **Success:** `200` `{ data: { emailVerifiedAt } }`; **idempotent**: valid+unused+unexpired → verify; already-used → no-op "already verified". **Conditional** set `usedAt` + `emailVerifiedAt`. 
- **Errors:** `400 VALIDATION_ERROR` (invalid token); token **expired**; token **already used** (no-op/already verified state; exact behavior per `USER-JOURNEY.md` 1.2); `429`. 
- **Validation:** token exists, not used, not expired. No info leak. 

### POST /api/auth/resend-verification
- **Purpose:** re-send verification email. **Rate-limited.** 
- **Auth:** public. **Body:** `{ email: string (required) }`. 
- **Success:** `200` generic (no account enumeration; don't reveal whether email exists/verified). 
- **Side effects:** issue **new** token; **invalidates nothing unless a new token is issued**; `ARCHITECTURE.md` §10. 
- **Errors:** `400`; `429 RATE_LIMITED`. **AR-2 pending.** 

### POST /api/auth/login
- **Purpose:** verify credentials; create session; set cookie. 
- **Auth:** public. **Body:** `{ email (required,valid), password (required) }`. 
- **Success:** `200` `{ data: { id, email, fullName, role, emailVerifiedAt } }` + **Set-Cookie** session (HttpOnly/Secure/SameSite=Lax). **Rotate session on login.** Role-based redirect is **frontend**; server returns role. 
- **Unverified account:** session may be allowed, **booking blocked** — **design proposal, not approved** (C-4); mandatory verification before booking is approved. 
- **Errors:** `400`; `401 UNAUTHENTICATED` **same generic "invalid email or password"** (no enumeration); `429 RATE_LIMITED`; `500`. 
- **Validation:** no reveal which field wrong. No password logging.

### POST /api/auth/logout
- **Purpose:** delete session + clear cookie. **Auth:** session. **Success:** `204` / `200`. **Errors:** `401`. 
- **Validation:** none. No body.

### GET /api/auth/me
- **Purpose:** current authenticated user. **Auth:** session. 
- **Success:** `200 { data: { id, email, fullName, role, emailVerifiedAt, createdAt } }`. `passwordHash` never returned. 
- **Errors:** `401 UNAUTHENTICATED`. 

### POST /api/auth/forgot-password — **PENDING A9**
- **Status:** **not built until A9 approved** (`ARCHITECTURE.md` §5; `design.md` §4 "if A9 approved"). No reset token schema approved (`DATABASE.md`). Proposed minimal email reset; not implemented. No invented fields. 
- (If approved: public; body `{ email }`; generic success; hashed single-use expiring reset token; `429`.) 

### POST /api/auth/reset-password — **PENDING A9**
- **Status:** **not built until A9 approved.** (If approved: public; consume hashed single-use expiring reset token; set new hashed password; invalidate sessions? not pinned.) No invented rules. 

---

## 3. Module 2 — User Management

Roles: `passenger|operator|admin`. **Admin-only** for management. Authz server-side; out-of-scope→404. (`requirements.md` §Roles; `ARCHITECTURE.md` §6.)

### GET /api/users — **admin**
- **Purpose:** paginated user list (admin monitoring + role management). **Auth:** admin. 
- **Query:** `page`, `limit`, filtering **PENDING U6/U7** (e.g. `role`, `email` search not pinned). 
- **Success:** `200 { data: [User...], meta }`. `passwordHash` never returned. 
- **Errors:** `401`, `403 FORBIDDEN`, `404`. 
- (baseline `design.md` §4 `GET /users`.)

### PATCH /api/users/:id/role — **admin**
- **Purpose:** change a user's role (`passenger`↔`operator`↔`admin`). 
- **Auth:** admin. **Body:** `{ role: 'passenger'|'operator'|'admin' (required, enum) }`. 
- **Success:** `200 { data: User }`. **Role read live per request → effective immediately.** 
- **Errors:** `400 VALIDATION_ERROR` (invalid role); `401`; `403`; `404`. 
- **Validation:** enum; **removing the last admin blocked?** **PENDING** (`USER-JOURNEY.md` §4.2; no rule); **operator assignment separate** (`POST /trains/:id/operator`). 
- (baseline `design.md` §4.)

### Operator account creation / promotion — **PENDING U4**
- **Status:** **not pinned.** Whether admin **creates operator accounts** or **promotes registered users** undecided (`USER-JOURNEY.md` U4; `ARCHITECTURE.md` §6 "account created by admin flow"). **No `POST /users` admin-create endpoint invented.** Promotion can use `PATCH /users/:id/role`. 

### Password management
- Password change endpoint **not in approved contract**; **password reset PENDING A9**. No invented endpoint. 

---

## 4. Module 3 — Train Management

`trains` collection; `code` unique; `name`; `createdBy` (server-recorded creator); `operatorId` nullable (**A7 pending**); no capacity; no fare on train; no train status. (`DATABASE.md`.) 

### GET /api/trains
- **Purpose:** list trains. **Auth:** **operator read own created + admin full**; **passenger reads trains via `GET /departures`**; no public train-admin; **public bare listing not pinned.** Scope server-side.
- **Role scoping (server-enforced):** **operator** → only own created (`createdBy == caller`) (out-of-scope→404); **admin** → all; **passenger** → **no train-admin**; public train listing **not explicitly pinned** (trains shown via `GET /departures`). 
- **Query:** `page`, `limit`. 
- **Success:** `200 { data: [Train...], meta }`. 
- **Errors:** `401`, `403`, `404`. 
- **Validation:** scope. 

### GET /api/trains/:id — **operator (own created) / admin**
- **Success:** `200 { data: Train }`. **Errors:** `401`,`403`,`404`. 

### POST /api/trains — **operator (creates own) / admin**
- **Purpose:** create train. **Role:** **operator** creates a train owned by the caller; **admin** creates an unassigned train (`operatorId = null`). 
- **Body:** `{ code (required, unique, trim, non-empty), name (required, trim, non-empty) }`. **`createdBy` and `operatorId` are server-owned** and must not be accepted from the client. 
- **Success:** `201 { data: Train }`. 
- **Errors:** `400`; `409 DUPLICATE_REQUEST` (duplicate `code`; unique index→409); `401`; `403`. 
- **Validation:** `code` unique; creator derived from the session (`createdBy`); operator-created trains set `operatorId = caller`; admin-created trains leave `operatorId = null`. 

### PATCH /api/trains/:id — **operator (own created) / admin**
- **Purpose:** edit `name`/`code`. 
- **Body:** subset of `{ code, name }`; `operatorId`/`createdBy` are not client-editable; operator assignment stays admin-only via `POST /trains/:id/operator`. 
- **Success:** `200`. **Errors:** `400`,`401`,`403`,`404`,`409`. 
- **Validation:** operator may edit only a train where `createdBy == caller`; no capacity field; no fare field; no status; unique `code`. 

### DELETE /api/trains/:id — **operator (own created) / admin**
- **Status:** **no business rule for deleting a train with departures/bookings**; **not invented**; deletion with dependents remains pending `DATABASE.md`. No cancellation implied. Operator may delete only a train where `createdBy == caller`. 

### POST /api/trains/:id/operator — **admin**
- **Purpose:** assign operator to train. **Auth:** admin. **Body:** `{ operatorId: ObjectId|null }`. 
- **Success:** `200 { data: Train }`. **Errors:** `400`,`401`,`403`,`404`. 
- **Validation:** `operatorId` references `users` with `role=operator` (or null to clear); **A7 one-operator pending**; **U4 pending**. 
- (baseline `design.md` §4.)

---

## 5. Module 4 — Route and Station Management

**Approved = `routes`, not `stations`.** No station endpoints. (`DATABASE.md` §6/§7.) `routes` `(origin,destination,active)`, unique `(origin,destination)`, no fare on route (`fares` separate). 

### GET /api/routes — public read; **admin** manage
- **Purpose:** list routes. **Public** list **active** routes (search). 
- **Query:** `origin`, `destination`, `page`, `limit`; matching **PENDING U6**. 
- **Success:** `200 { data: [Route...], meta }`. 
- **Role:** public read; admin full manage; operator no; (`design.md` §4 `GET /routes`.)

### GET /api/routes/:id
- **Success:** `200 { data: Route }`. **Errors:** `404`. 

### POST /api/routes — **admin**
- **Body:** `{ origin (required,trim,non-empty), destination (required,trim,non-empty), active? (bool, default true) }`. 
- **Success:** `201`. **Errors:** `400`; `409 DUPLICATE_REQUEST` (duplicate `(origin,destination)`; unique→409; code unresolved); `401`,`403`. 

### PATCH /api/routes/:id — **admin**
- **Body:** `origin`/`destination`/`active` subset. **Success `200`. Errors `400`,`401`,`403`,`404`,`409`.** No invented cascade rules for departures. 

### DELETE /api/routes/:id — **admin**
- **Status:** baseline has DELETE; no rule for route with departures/fares; not invented. 

### PUT /api/routes/:id/fare — **admin** (`design.md` §4 `PUT /routes/:id/fare`)
- **Purpose:** set/update **one fare per route**. **Operators cannot.** 
- **Body:** `{ amountMinor: integer ≥1 (required, no floats; zero/negative rejected; no invented price), currency: string (required; PENDING A1; value not hardcoded) }`. 
- **Success:** `200 { data: Fare }`. Creates `fares` (unique `routeId`) or updates; **applies to NEW bookings only; existing bookings keep snapshot.** 
- **Errors:** `400 VALIDATION_ERROR` (invalid fare); `401`,`403`,`404`. 
- **No fare history;** no fare editing by operator. 
- **Fare read:** fare shown on departure/search; **missing fare → departure shows "Fare not set", booking blocked** (no invented price). 

### Stations — **no endpoints; PENDING**
- No `stations` collection; no `/api/stations`. `origin`/`destination` strings. Station master data + matching **not specified**; adding stations needs approval. **Normalization/matching PENDING U6.** 

---

## 6. Module 5 — Schedule Management

**`departures`, not `schedules`.** Concrete dated departure `{ trainId, routeId, departureAt(UTC), seats[100] }`. **Recurring PENDING A4; no recurrence endpoints.** Unique `(trainId, departureAt)`; only **future** departures listed/bookable; no departure `status`. (`DATABASE.md`.) 

**Scope:** **operator** own trains only (`train.operatorId==caller`, →404); **admin** all; **passenger** read only. Creation for operator **PENDING U3**; baseline operator own + admin full. 

**Editing/deletion PENDING U2 + AR-8** (see `PATCH`/`DELETE` below + §22 API-C1). 

### GET /api/departures — read; scope
- (Also module 6 search; here scoped listing.) **Query:** `routeId`, `trainId`, `page`, `limit`, own/all scope. **Success `200 {data,meta}`.** 

### POST /api/departures — **operator(own train; pending U3) / admin**
- **Body:** `{ trainId (required ObjectId), routeId (required ObjectId), departureAt (required ISO-8601 UTC; valid; future? only-future listing; no invented travel-date rules; A10 pending) }`. 
- **Success:** `201 { data: Departure }`. Server creates **exactly 100 embedded seats** (`number`1..100, `AVAILABLE`, `bookingId:null`). 
- **Errors:** `400`; `409 DUPLICATE_REQUEST` (**duplicate train+time**; unique `(trainId,departureAt)`→409; `USER-JOURNEY.md` "A departure already exists at this time"); `401`,`403`,`404`. 
- **Validation:** references valid; unique; no `capacity`/`seats`/`status`/fare client-set. 

### PATCH /api/departures/:id — **operator(own; pending U3) / admin**
- **Purpose:** edit. **Success `200`. Errors `400`,`401`,`403`,`404`,`409`.** 
- **No capacity editing; no seat-structure editing; no fare.** 
- **PENDING U2 + AR-8 (must-flag):** approved baseline has PATCH, **but** `ARCHITECTURE.md` §8 says *until U2 decided, **refuse edits to `departureAt`/`routeId` once any booking exists*** + **`USER-JOURNEY.md` "Editing a booked departure Blocked"**. No silent change; exact editable-fields pending U2. 

### DELETE /api/departures/:id — **operator(own; pending U3) / admin**
- **PENDING U2 + AR-8:** baseline has DELETE, **but `ARCHITECTURE.md` §8 says until U2 decided "must not offer departure deletion"**; no booked-departure deletion; **no cancellation.** Not finalized. 

---

## 7. Module 6 — Train Search

Public read. `GET /departures` baseline. **Only future**; fare + free-seat count; **not real-time; server re-checks at booking.** Search matching **PENDING U6**; timezone **PENDING A10**; currency **PENDING A1**. 

### GET /api/routes — public (module 4; search source/destination listing)
- list active routes `?origin=&destination=`. 

### GET /api/departures — public (`design.md` §4)
- **Purpose:** find trains by route + travel date; list **future** departures with fare + free-seat count. 
- **Query:** `routeId` (ObjectId; baseline `routeId=&date=`; `USER-JOURNEY.md` searches source+destination+date then picks a route first; **search matching PENDING U6**; `routeId` baseline param), `date` (travel date; **A10 timezone pending**; **U6 whether date required pending**; invalid past date rejected `USER-JOURNEY.md`), `page`, `limit`. 
- **Success:** `200 { data: [ { id, train, route, departureAt, fare{amountMinor,currency}, freeSeatCount, totalSeats:100, ... } ], meta }`. **fare + free-seat count.** Free seat = `status=AVAILABLE && bookingId==null` **after lazy expiry**. 
- **Fare:** per route; missing → "Fare not set", `freeSeatCount` still shown, booking blocked. 
- **Errors:** `400 VALIDATION_ERROR`; `404`. No invented "nearby dates". Empty → `data:[]`. 
- **Side effect:** **lazy expiry** before reading availability. (`ARCHITECTURE.md` §8.) 

### GET /api/departures/:id — public (+ scope for operator/admin)
- **Success:** `200 { data: { id, train, route, departureAt, fare, seatMap: [{ number, status, sold?... }], ... } }`. **Seat map number + status.** Sold seats `bookingId!=null` → not selectable; `BLOCKED` not selectable. **No passenger names on public seat map.** 
- **Lazy expiry** first. 
- **Departure passed → not in search; direct link "departure has passed"; 404 unknown.** 
- **Operator** own seat map + scope; **operator cannot read/set fares** (`USER-JOURNEY.md` 3.4); seat map still shown; **whether `fare` is exposed to operator on own departure not pinned; no invented**; operator can't *set* fare. 

---

## 8. Module 7 — Seat Availability

**Seats embedded in `departures`, exactly 100**, `number`1..100 (**A5 pending**; cap-100 binding), `status AVAILABLE|BLOCKED`, `bookingId` null→held/sold. Free = `AVAILABLE && bookingId==null` (after lazy expiry). No `seats` collection; no seat classes; no per-seat price on departure; no per-seat timer (hold on booking `expiresAt`). (`DATABASE.md`.) 

### Seat map reads
- `GET /api/departures/:id` returns seat map. **Not real-time;** server re-checks at booking. 
- **Display** available/sold/blocked (`USER-JOURNEY.md` 2.2); **storage 2-status + bookingId.** 

### POST /api/departures/:id/seats/:seatNumber/block — **operator(own; pending A8/U3) / admin**
- **Purpose:** block an **unsold** seat. `seatNumber` integer. 
- **Atomic:** `BLOCKED` only where `bookingId==null`; cannot block sold/held; sold can never be blocked/altered. 
- **Success `200`. Errors `400`,`401`,`403`,`404`,`409 SEAT_UNAVAILABLE`.** Seat sold concurrently → rejection after re-check (atomic). 
- **PENDING A8:** block/unblock-unsold semantic proposed, confirm. 
- (`design.md` §4.)

### POST /api/departures/:id/seats/:seatNumber/unblock — **operator(own; pending A8/U3) / admin**
- **Atomic:** `AVAILABLE` only where `bookingId==null`. **Success `200`. Errors...** 
- **Sold seats cannot be unblocked** (not blocked anyway). 

### GET /api/departures/:id/manifest — **operator(own; PENDING A12) / admin**
- **Purpose:** read-only **manifest** (seat + `passengerName`) for operator's own departures. **PENDING A12.** No fare; no other passenger PII. **Success `200`.** No booking edits. 

**Capacity:** fixed 100; no add/remove seat; operators can't change capacity. **Lazy expiry** releases holds (§17). No blocked-sold conflict. 

---

## 9. Module 8 — Seat Reservation and Booking

**Only `passenger`, verified email.** One booking : one departure : **≥1 specific seat**; specific seat numbers; no per-person cap; no seat class; no cancellation. (`requirements.md`.) Server authority; recompute fare + availability; no client price/status. 

### POST /api/bookings — **passenger (verified email)** (`design.md` §4)
- **Purpose:** create pending booking; **atomically claim seats (10-min hold);** initiate payment; return **pending booking + payment redirect URL**. 
- **Auth:** `requireAuth` + `requireVerifiedEmail` + `passenger`. **Unverified → `403 EMAIL_NOT_VERIFIED`.** 
- **Request body:** `{ departureId: ObjectId (required), seats: [ { seatNumber: integer (required; valid range; **A5 pending**; unique in array; count≥1; no max pinned), passengerName: string (required; trim; non-empty; max length at boundary; **PENDING A6**; **no age/gender/ID added**) } ] }`. 
- **Ignored/rejected:** any client `price`, `total`, `fare`, `amount`, `currency`, `status`, `paymentStatus`, `userId`, `bookingId`, `expiresAt`, `role`. 
- **Server-side sequence** (`ARCHITECTURE.md` §8; `DATABASE.md`): 
  1. validate; 
  2. **lazy expiry**; 
  3. load departure + route + **fare**; **no fare → blocked** (no invented price); 
  4. **future + bookable** check; 
  5. **recompute `totalMinor = fare × seatCount`**; 
  6. insert **`PENDING_PAYMENT`** booking `expiresAt=now+10min`, **fare snapshot**, seat lines (`seatNumber`,`passengerName`,`priceMinor=fare`); 
  7. **atomic claim** (one `findOneAndUpdate`; filter no requested seat blocked/held; `arrayFilters`; no partial); 
  8. claim fails → **delete just-created pending booking** → **`409 SEAT_UNAVAILABLE`**; 
  9. create `payments` `INITIATED` (**unique `tran_id`**; server amount); 
  10. initiate SSLCommerz → **return redirect URL**. 
- **Success:** `201 { data: { booking: Booking, payment: Payment, paymentRedirectUrl: string /* gateway URL; field name not pinned; PENDING */ } }`. 
- **Errors:** `400 VALIDATION_ERROR`; `401`; `403 EMAIL_NOT_VERIFIED`/`FORBIDDEN`; `404 NOT_FOUND`; `409 SEAT_UNAVAILABLE`; `409 FARE_NOT_SET`*(code unresolved; rule pinned)*; `409 DUPLICATE_REQUEST`; `429 RATE_LIMITED` (AR-2); `500`. 
- **Validation:** seat numbers unique + in-range + valid + count≥1; verified email; server recheck; **no read-then-write reliance; atomic single-doc; no overselling.** 
- **Notes:** if process dies between insert + claim, booking holds no seats + expires harmlessly; after claim before payment, lazy expiry releases. `DUPLICATE_REQUEST` + atomic claim → **one booking; no duplicate charge/seats.** (`USER-JOURNEY.md` §5.)

### GET /api/bookings — **passenger (own)**; admin monitoring separate (§13)
- **Purpose:** own bookings, **newest first**. **Auth:** passenger. **Query:** `page`,`limit`, `status` filter? **PENDING U7** (which statuses shown; design proposal show all labelled); **U6**. 
- **Success `200 {data,meta}`.** **No cancel/refund action.** No booking → `data:[]`. 

### GET /api/bookings/:id — **passenger(own; 404 others); admin (monitoring); operator manifest separate**
- **Success:** `200 { data: Booking }`. **`userId==caller` or admin; else 404.** 
- **Shows:** booking id, status, train, route, departureAt, seat numbers, passengerNames, total, currency, fare snapshot, `expiresAt`, `confirmationEmailSentAt`, payment(s) (`GET` payment via admin or embedded link; payment record separate `payments`). **No fake ticket; real status.** **Ticket format PENDING U1 + AR-7.** 
- **Lazy expiry** re-evaluate (`EXPIRED` + release). **`MANUAL_REVIEW` shown.** 

### POST /api/bookings/:id/payments — **passenger(own)** (`design.md` §4)
- **Purpose:** **retry payment for still-`PENDING_PAYMENT`, unexpired booking.** 
- **Auth:** owner. **Body:** none (server re-uses booking total; no client amount). 
- **Server:** re-check lazy expiry + `PENDING_PAYMENT` + `expiresAt>now` + seats still held; create **new `payments` `INITIATED`** (new unique `tran_id`; hold `expiresAt` **unaffected**; **handling prior `INITIATED` unpinned §21**); re-initiate SSLCommerz. 
- **Success `200 { data: { booking, payment, paymentRedirectUrl } }`.** 
- **Errors:** `401`,`403`,`404`, `409 BOOKING_EXPIRED`, `409 SEAT_UNAVAILABLE`, `409 DUPLICATE_REQUEST`, `500`. 
- **Not** retry for `CONFIRMED`/`EXPIRED`/`PAYMENT_FAILED`/`MANUAL_REVIEW`. 

### No cancellation / no refund endpoints
- No `DELETE /bookings`, no cancel, no refund, no refund dashboard, no waitlist, no seat reassignment. **Manual refund (if any) outside app.** `MANUAL_REVIEW` resolution **PENDING U5** + no endpoint pinned (§20 + §21). 

---

## 10. Module 9 — Payment and SSLCommerz Webhooks

**Separate `payments` collection; `N payments : 1 booking`.** `payments.bookingId→bookings`; no `booking.paymentId`. Server-computed amount == `bookings.totalMinor`; currency match; **server re-verifies provider; never trust client/URL/IPN; never mark paid from client callback alone; idempotent & replay-safe.** SSLCommerz sandbox + **replaceable provider** (AD-7); no other provider approved. No raw payloads/card data stored. (`ARCHITECTURE.md` §9; `DATABASE.md`.) 

**Provider abstraction** (`ARCHITECTURE.md` §9; not app code): `initiate(booking, amount, currency, callbackUrls) → redirectUrl`; `verify(transactionId) → { status, amount, currency, providerTxnId }`. 

### Payment creation (not a standalone public endpoint)
- Payment initiation happens via `POST /api/bookings` + `POST /api/bookings/:id/payments`. Server creates `Payment(INITIATED)`, unique **`tran_id`** = `providerTxnId`, **server amount**, server credentials, returns **SSLCommerz redirect URL**. Browser never supplies amount. 
- **No separate `POST /payments` initiation endpoint in baseline.** 

### Payment callbacks — public, **verification required** (`design.md` §4; `ARCHITECTURE.md` §9) 

#### POST /api/payments/sslcommerz/ipn — **public, server-to-server**
- **Purpose:** SSLCommerz IPN; verify then update. **Content-Type `application/x-www-form-urlencoded`.** 
- **Auth:** **not session**; **authenticity via server-side verification** (NOT trust body). 
- **Request:** provider form fields incl. `tran_id`, `status`, `amount`, `currency`, etc. **All untrusted; re-verify.** 
- **Processing:** lazy expiry → lookup `payments` by **`tran_id`; reject unknown** → **call SSLCommerz validation API** → check **status + amount + currency + transaction id vs stored payment + booking** → **payment→PAID (unique providerTxnId; conditional)** → **conditional booking `PENDING_PAYMENT→CONFIRMED`** if unexpired + seats still held → else `MANUAL_REVIEW`. 
- **Success:** `200` (ack; **idempotent repeated no-op**). **Errors:** `400` unknown/unverifiable; `500`. **Repeated IPN no-op; no duplicate email.** 

#### GET /api/payments/sslcommerz/success — **public browser return**
- **Purpose:** browser return; **verify server-side; then redirect** (frontend target **PENDING U8**). 
- **Auth:** **not trusted**; **verify transaction with SSLCommerz first**; **never confirm from query params.** 
- **Success:** redirect to confirmation/ticket (or `MANUAL_REVIEW` review page). **Idempotent.** 
- **`MANUAL_REVIEW` lands on review page; no ticket.** (`USER-JOURNEY.md` 2.6.) 

#### GET /api/payments/sslcommerz/fail — **public browser**
- **Purpose:** payment failed. **Security note (`ARCHITECTURE.md` §9):** browser-reachable; **do NOT release another user's seats because someone opened URL;** require **authenticated owner session** OR **verify transaction with SSLCommerz first;** **a failure callback that cannot be verified changes nothing.** 
- **Effect (if verified + owner):** verified failure → **booking `PAYMENT_FAILED` + release seats;** (payment `PAYMENT_FAILED` per `DATABASE.md` C-5; **ordering vs `EXPIRED` not pinned §21**). baseline says "Mark failed, release seats." 
- **Success `200`.** No cancellation/refund. 

#### GET /api/payments/sslcommerz/cancel — **public browser**
- **Purpose:** passenger cancelled at gateway. Same security as `/fail`. **Verified-failure handling; release seats; booking `PAYMENT_FAILED`.** `USER-JOURNEY.md` "Passenger cancels at gateway → seats released." baseline "mark failed, release seats." 
- **A cancelled attempt does not invent a `CANCELLED` booking status;** no cancellation. 

### Verification & security (§19)
- never confirm from client/query alone; re-verify provider; check amount+currency+txn; reject unknown `tran_id`; owner/origin session for browser callbacks; no state change from unverifiable failure; **no invented signature scheme** (SSLCommerz validation API; exact provider signing not pinned); no secrets logged; no full payload stored. 

### Payment status vocabulary
- **`INITIATED` → `PAID` | `PAYMENT_FAILED`;** `PAID` idempotent; no `REFUNDED`/`CANCELLED`. Admin display `PENDING`/`INITIATED` vs `PAID` (`USER-JOURNEY.md` 4.5); **exact provider-status mapping + payment-level naming pending §21**; `MANUAL_REVIEW` is **booking** status, paid-after-expiry payment stays `PAID`. 

### MANUAL_REVIEW (§20) + no multi-doc transaction required (§19)
- payment **PAID** first; booking conditional; loser→`MANUAL_REVIEW`. 

---

## 11. Module 10 — Email Notifications

**Provider Resend, backend-only.** **No dedicated public "send email" REST endpoints in approved contract.** Email is a **server-side side effect**; not a source of truth; not stored in a `notifications` collection (none approved); sent **after DB commit; awaited; short timeout; no queue/outbox (AD-9); no cron.** (`ARCHITECTURE.md` §10; `DATABASE.md`.) SPF/DKIM + no-reply (operational). No passwords/tokens/payment payloads in email/logs. 

### Approved triggers (`ARCHITECTURE.md` §10 table)

| Trigger | Email | API relation |
|---|---|---|
| Registration | verify email (token link; rate-limited resend) | `POST /auth/register`, `POST /auth/resend-verification` |
| Resend verification | verify email; invalidates nothing unless new token | `POST /auth/resend-verification` |
| Booking confirmed | confirmation/digital ticket (booking id, train, route, departure, seats, names, total; **+currency `USER-JOURNEY.md`**; **no fake**) | on `PENDING_PAYMENT→CONFIRMED`; `confirmationEmailSentAt` set **only after success**; repeated IPN no resend; **`PENDING U1` format; no PNR** |
| Paid after expiry `MANUAL_REVIEW` | review notice; no seat; no auto-refund; support will follow up | on `MANUAL_REVIEW`; **no `confirmationEmailSentAt`; no pinned field; no notifications collection** |

### Idempotency & failure
- `confirmationEmailSentAt` set once after success; repeated callback no resend. **Email failure must not roll back confirmed booking;** log safe error; **resend option; `AR-6` retry pending; no cron sweep; no outbox.** Registration email failure doesn't roll back account. 

### Resend-confirmation endpoint — **PENDING**
- **No explicit `POST /bookings/:id/resend-email` in approved baseline.** `USER-JOURNEY.md` 2.6 + `ARCHITECTURE.md` §10 "allow a resend from the booking page" + `AR-6`. **Not invented;** `PENDING` exact path/payload. 

### No email-trigger admin endpoints invented. 

---

## 12. Module 11 — Operator Dashboard

**No dedicated `/dashboard` endpoint in approved contract.** Operator dashboard is **composed** of scoped endpoints; server-side train scope `train.createdBy==caller`, departure scope `train.operatorId==caller`; **out-of-scope→404**; **no fares; no user mgmt; no capacity; no other operators; no cancellation.** (`USER-JOURNEY.md` §3; `ARCHITECTURE.md` §6.) 

### Composition (pinned endpoints; operator scope)
- `GET /api/trains` (own created; `GET /trains/:id` own created); `POST /api/trains` (creates own) 
- `GET /api/departures` (own trains; `GET /departures/:id`; seat map) 
- create/edit departures own trains (**pending U3**; editing booked **pending U2/AR-8**) 
- `POST /api/departures/:id/seats/:seatNumber/block` + `.../unblock` (own; unsold; **pending A8**) 
- `GET /api/departures/:id/manifest` (own; read-only; **pending A12**) 
- no fares; no users; no payments (`Monitor payments` operator no; `ARCHITECTURE.md` §6); no cancellation/refund. 

### No operator-aggregate endpoint pinned
- No `GET /api/operator/dashboard`, no operator payment access; **not invented.** KPIs/lists pending U6/U7. No trains assigned → empty state. 

---

## 13. Module 12 — Admin Dashboard

**Admin full access**, still server-validated; no cancellation/refund. (`USER-JOURNEY.md` §4; `ARCHITECTURE.md` §6.) **No dedicated `/admin/dashboard` aggregate endpoint in approved contract;** dashboard composed of admin endpoints; **not invented.** 

### Pinned admin endpoints (`design.md` §4 + `ARCHITECTURE.md` §6)

**Users** (module 2): `GET /api/users`, `PATCH /api/users/:id/role`, `POST /api/trains/:id/operator`. Operator creation **pending U4**; last-admin **pending**. 

**Routes + fares** (module 4): `GET/POST/PATCH/DELETE /api/routes`, `PUT /api/routes/:id/fare`. 

**Trains** (module 3): `GET/POST/PATCH/DELETE /api/trains`, `POST /api/trains/:id/operator`. Operator train CRUD is limited to trains they created; admin is unrestricted. 

**Departures** (module 5): `GET/POST/PATCH/DELETE /api/departures`, seat block/unblock, `GET /api/departures/:id/manifest`; editing/deletion **pending U2/AR-8**; capacity fixed. 

**Booking & payment monitoring** (`USER-JOURNEY.md` 4.5; `ARCHITECTURE.md` §6 "all"): admin can read bookings + payments + provider txn status; `MANUAL_REVIEW` flagged; provider-unavailable → no guessing. 
- Passenger `GET /api/bookings` own; admin full access... **exact admin list path + filters NOT pinned**; **PENDING U6/U7**; **no cancellation/refund action**; **`MANUAL_REVIEW` resolution PENDING U5; no `MANUAL_REVIEW`-resolution endpoint pinned.** No invented `/admin/bookings`/`/admin/payments`. 

### MANUAL_REVIEW admin view
- query `bookings.status=MANUAL_REVIEW`; admin identifies paid-but-not-confirmable; **no auto confirm/refund; manual refund outside app; resolution actions PENDING U5; no `resolved*` fields.** (`DATABASE.md`.) 

---

## 14. Booking state transitions

**`bookings.status`; explicit + validated; no arbitrary status writes; conditional single-document updates only** (`AGENTS.md` §7; `ARCHITECTURE.md` §8/§9; `DATABASE.md`). Enum `PENDING_PAYMENT|CONFIRMED|EXPIRED|PAYMENT_FAILED|MANUAL_REVIEW`. **No `CANCELLED`, no `REFUNDED`, no `WAITLISTED`.** Only A2/A3 resolved. 

```
POST /bookings ─► PENDING_PAYMENT (expiresAt = createdAt + 10min; hold active)
   PENDING_PAYMENT ─(server-verified payment + hold active + seats held; payment PAID first)─► CONFIRMED
   PENDING_PAYMENT ─(expiresAt <= now; lazy; conditional; release seats)───────────────────────► EXPIRED
   PENDING_PAYMENT ─(verified payment failure; release seats)──────────────────────────────────► PAYMENT_FAILED
   PENDING_PAYMENT ─(verified payment but hold expired / seats no longer held)─────────────────► MANUAL_REVIEW
   EXPIRED         ─(late verified payment; seats not held)────────────────────────────────────► MANUAL_REVIEW
```

- **→ `CONFIRMED`:** conditional `PENDING_PAYMENT→CONFIRMED`, `expiresAt>now`, seats still held, **payment already `PAID`**; repeated callbacks no-op; no auto-confirm on expiry. 
- **→ `EXPIRED`:** `PENDING_PAYMENT→EXPIRED` conditional `expiresAt<=now`, lazy only; seats released; can't race `CONFIRMED`. 
- **→ `PAYMENT_FAILED`:** verified payment failure; conditional; seats released; no confirm; **ordering vs `EXPIRED` when failure arrives after expiry not pinned (§19 + §21).** Unverifiable failure changes nothing. 
- **→ `MANUAL_REVIEW`:** payment verified but `EXPIRED`/seats no longer held; from `PENDING_PAYMENT` or `EXPIRED`; payment `PAID`; **no seat re-assignment; no automatic refund; notify; no promise.** 
- **Terminal:** `CONFIRMED`, `PAYMENT_FAILED`, `MANUAL_REVIEW` (+ `EXPIRED` except `EXPIRED→MANUAL_REVIEW`); **no transitions out of `MANUAL_REVIEW` pinned; `U5`; no `resolved*`.** 
- **Seats on transition:** `CONFIRMED` keeps `bookingId`; `EXPIRED`/`PAYMENT_FAILED` clear `bookingId`; `MANUAL_REVIEW` leaves `departure.seats` untouched (not re-claimed); immutable `bookings.seats[]` unaffected. 

**Booking-creation API errors** map to these states; e.g. claim fail→`409 SEAT_UNAVAILABLE` (no booking); `PAYMENT_FAILED`→release; etc. 

---

## 15. Payment state transitions

**`payments.status`; conditional; idempotent.** `INITIATED→PAID|PAYMENT_FAILED`. No `REFUNDED`/`CANCELLED`/`MANUAL_REVIEW`. (`DATABASE.md`.)

- **`INITIATED`:** payment doc created; SSLCommerz initiated; booking `PENDING_PAYMENT`. Admin display `PENDING`/`INITIATED`. 
- **→ `PAID`:** provider-verified; **unique `providerTxnId`; repeated no-op; payment marked PAID BEFORE booking confirmed.** amount+currency+txn match. Then booking conditional `→CONFIRMED`; loser→`MANUAL_REVIEW`. 
- **→ `PAYMENT_FAILED`:** verified failure; release seats; booking `PAYMENT_FAILED`. Unverified/unknown failure changes nothing. 
- **`MANUAL_REVIEW` booking + `PAID` payment** valid combo. 
- **No automatic refund**; manual outside app. 
- Exact payment-level vocabulary + provider mapping + retry handling of prior `INITIATED` **pending (§19 + §21).** 

**Payment ↔ booking:** `N payments : 1 booking`; amount==`bookings.totalMinor`; currency match; verified; no reverse `paymentId`. 

---

## 16. 10-minute temporary seat hold

**Confirmed finalized #9 + A2.** Seats reserved **atomically at booking creation**; held **10 minutes**; **`bookings.expiresAt = createdAt + 10 min (UTC)`**; active while `status=PENDING_PAYMENT` AND `expiresAt>now`; released **lazily; no cron; no TTL on seats/bookings.** 

- **Atomic claim:** one `findOneAndUpdate` on departure; no requested seat `number∈requested` has `status!=AVAILABLE` or `bookingId!=null`; set `bookingId` via `arrayFilters`; **all-or-nothing; no partial; no read-then-write; single-doc atomicity.** Claim fails→delete pending + `409 SEAT_UNAVAILABLE`. 
- **Lazy expiry ordering** before availability reads + claims + payment confirmation (expired-not-yet-released hold still has `bookingId`; **Mongo can't join `bookings` inside `arrayFilter`**; release first). 
- **10 minutes approved constant;** read from approved config; **not a per-record field; no hold-extension/renewal pinned; not extended by payment retry.** `expiresAt` not TTL. 
- **Expiry conditional** `PENDING_PAYMENT` can't race `CONFIRMED`. 
- **MANUAL_REVIEW** if payment verified after expiry + seat unavailable. 
- **API-visible:** `PENDING_PAYMENT` + `expiresAt`; `EXPIRED`; `BOOKING_EXPIRED` 409; `SEAT_UNAVAILABLE` 409. 

---

## 17. Lazy expiry & release (no cron)

`ARCHITECTURE.md` §8 AD-13 + `design.md` §3. **No background job; no cron; no TTL for holds; nothing auto-deletes.** 

**Two-step idempotent conditional sequence per expired booking:** 
1. `findOneAndUpdate { _id, status: PENDING_PAYMENT, expiresAt <= now } → EXPIRED` (conditional; can't race `CONFIRMED`). 
2. on `departures` `departureId`: clear `bookingId→null` where `seats.bookingId==booking._id` (not touching `status`; sold seats aren't `PENDING_PAYMENT`-owned; clearing null idempotent; **can't release `CONFIRMED` seats**). 

**Lazy triggers only:** before free-seat counts/seat map; before claim; payment callbacks/IPN; `GET /bookings/:id`; `POST /bookings/:id/payments`. Candidate scan index `(status,expiresAt)`. 

**`PAYMENT_FAILED` seats released** same way (verified failure). **`MANUAL_REVIEW` doesn't re-claim/re-assign.** 

**TTL** only `sessions.expiresAt`, `email_verification_tokens.expiresAt` (approx ~1min; code re-checks). Not `bookings`. 

---

## 18. Duplicate booking prevention

**A seat sold at most once per departure; enforced in DB; no read-then-write.** (`requirements.md` #3; `ARCHITECTURE.md` §8; `DATABASE.md`.) 

1. **Single-document atomicity**; whole multi-seat claim = one `findOneAndUpdate`; concurrent requests can't both match; **one winner; loser `409`; nothing partially claimed.** No in-memory lock; no `__v`-only reliance; no cross-collection unique on seat. 
2. **Claim filter re-checks at write time** (not stale read): no requested seat blocked/held; `409 SEAT_UNAVAILABLE` + refreshed map; stale maps can't oversell. 
3. **Fixed structure:** exactly 100 unique `number`s; no add/remove seat; `bookingId`→≤1 booking; release only clears `bookingId`; no separate seat docs; seat can't exist in two departures. 
4. **Double-submit/repeated submit → one booking.** Second claim sees `bookingId!=null`→409; loser removed; **no duplicate charge**; payment idempotency separate; `DUPLICATE_REQUEST`; **no invented idempotency-key.** 
5. **No native unique-inside-array**; `number`-uniqueness + seatNumber-uniqueness are app/construction/validation invariants; **seat-sold-once still DB-enforced** via atomic update. **Concurrency tests** required. 
6. **Operator blocking can't override sold;** atomic `bookingId==null` filter; sold can't be blocked. 
7. **Lazy expiry ordering** prevents squatting + race. 
8. **Payment replay** separate: unique `providerTxnId` + conditional status; `PAID`/`CONFIRMED` no-op. 

---

## 19. Payment verification & webhook security

(`ARCHITECTURE.md` §9; `AGENTS.md` §7.) 

1. **Never confirm from client callback/query/URL/IPN alone.** Never mark paid from client. Never trust client `paymentStatus`, `amount`, `currency`, `status`, `price`. 
2. **Look up `payments` by `tran_id`; reject unknown.** 
3. **Server re-verifies with SSLCommerz** (validation API; not return-URL); check **status + amount + currency + transaction id vs stored payment + booking.** 
4. **Confirm idempotently:** payment→`PAID` (unique `providerTxnId`; conditional); then conditional booking `PENDING_PAYMENT→CONFIRMED` (unexpired + seats held); **payment PAID first;** loser→`MANUAL_REVIEW`. 
5. **Repeated callbacks no-op.** 
6. **Verified failure → `PAYMENT_FAILED` + release seats;** unverified failure **changes nothing.** 
7. **`MANUAL_REVIEW`** if valid payment + `EXPIRED`/seats no longer held; no reassign; no refund; notify. 
8. **Browser `/fail`,`/cancel` security:** browser-reachable; **don't release another user's seats;** require **owner session** OR **verify provider first.** 
9. **CSRF/SameSite/Origin for app endpoints;** public payment callbacks **not** relying on session for trust; **verify provider.** 
10. **No raw payloads/card/secrets stored or logged;** `providerTxnId`; no invented signature scheme. 
11. **No multi-document transaction required** (payment+booking could be wrapped later per `ARCHITECTURE.md` §9; currently conditional + idempotent + ordering + `MANUAL_REVIEW` safe outcome). 

### Payment verification & webhook security + MANUAL_REVIEW are detailed in §10 + §19 + §20.

---

## 20. MANUAL_REVIEW handling

**Confirmed finalized #10 + A3.** 

- **Condition:** payment **verified** BUT **hold expired** / **seats no longer held** (booking already `EXPIRED`, seats released or re-taken; payment `PAID` first; hold-active + seats-held requirement). 
- **Storage:** `bookings.status = MANUAL_REVIEW`; `payments.status = PAID`; seat `bookingId` back-refs **not** retained; immutable `bookings.seats[]` snapshot kept; `departure.seats` untouched; **no seat re-assigned;** `expiresAt` past; `confirmationEmailSentAt` null; no `manualReview` subdoc; no `notifications`; **no extra field pinned.** (`DATABASE.md`.) 
- **Nothing auto:** **no automatic confirm; no automatic refund; no alternative seat; no cancellation; no promise.** 
- **Notify passenger:** email + UI `MANUAL_REVIEW` page; review notice; no ticket. (`ARCHITECTURE.md` §9/§10; `USER-JOURNEY.md` 2.5/2.6.) **No pinned notification-tracking field.** 
- **Admin:** identify `status=MANUAL_REVIEW`; paid-but-not-confirmable; no auto confirm/refund; **manual refund outside app;** **resolution actions PENDING U5; no transitions out pinned; no `resolvedAt`/`resolvedBy`; no `MANUAL_REVIEW`-resolution endpoint pinned.** 
- **Trigger phrasing** (`requirements.md` #10 "paid after expiry + seat unavailable" vs `design.md`/`ARCHITECTURE.md` "`EXPIRED` or seats released/no longer held") reconciled by lazy-expiry ordering + hold-active; **exact `PAYMENT_FAILED` ordering not pinned §21.** 
- **Transitions in:** `PENDING_PAYMENT→MANUAL_REVIEW`, `EXPIRED→MANUAL_REVIEW`. No `MANUAL_REVIEW→X` pinned. 

---

## 21. Unresolved decisions (PENDING; not decided here)

Per `AGENTS.md` §3/§11 + `design.md` §1 + `USER-JOURNEY.md` §6 + `ARCHITECTURE.md` §14 + `DATABASE.md` §24–25. **Only A2 + A3 resolved. No invented rules; no defaults adopted as approved; public-API-contract changes require approval.** Existing IDs referenced; not recreated.

### Affecting this API contract

| ID | Unresolved | API impact |
|---|---|---|
| **A1** | currency + minor-unit name | `currency` value; `amountMinor`/`totalMinor`; SSLCommerz currency; **not hardcoded**; BDT+poisha proposed. |
| **A4** | concrete vs recurring schedules | `/departures`; no recurrence endpoints; concrete proposed. |
| **A5** | seat numbering format | `seatNumber`; `seat.number`; cap-100 binding; 1–100 proposed. |
| **A6** | passenger fields per seat | `passengerName` only proposed; **no age/gender/ID added**; not approved. |
| **A7** | one operator per train | `operatorId`; nullable; proposed. |
| **A8** | "manage seat availability" meaning | block/unblock unsold proposed; **blocked storage**; semantic pending. |
| **A9** | password reset | `/forgot-password`,`/reset-password` **not built** until approved. |
| **A10** | timezone | UTC storage; display/search pending; `date` semantics pending. |
| **A11** | first admin | seed/env; no public admin signup; no endpoint. |
| **A12** | operator manifest + passenger names | `GET /departures/:id/manifest`; pending. |
| **A13** | departure cancellation (≠ ticket cancellation) | no departure status; out-of-scope proposed; pending. |
| **A2** | resolved 10-min hold | `expiresAt`. |
| **A3** | resolved `MANUAL_REVIEW` | booking status. |
| **U1** | digital ticket format + booking reference | raw id vs PNR vs PDF/QR; ObjectId; no PNR; `/success` redirect. |
| **U2** | edit/delete departure with bookings | **AR-8** refuse `departureAt`/`routeId` edit once booked + no deletion proposed; pending; baseline PATCH/DELETE conflict (§22 API-C1). |
| **U3** | operator CRUD rights | operator schedule create/edit/delete; pending; baseline read-own + admin. |
| **U4** | operator creation vs promotion | `PATCH /users/:id/role`; no admin-create pinned. |
| **U5** | `MANUAL_REVIEW` admin resolution | no endpoint; no `resolved*`; no transitions; manual refund outside. |
| **U6** | search matching + filtering | `/routes`,`/departures`,`GET /users`, lists; not pinned. |
| **U7** | booking-history status coverage | `GET /bookings`; `status` filter; `(userId,status)`. |
| **U8** | post-payment landing | `/success` redirect target. |
| (`USER-JOURNEY.md` §4.2) | removing last admin | no rule. |
| **AD-1…AD-15** | architecture proposals | need sign-off; schema/contract as designed. |
| **AR-1…AR-8** | pending architecture | notably **AR-2 rate limiting** (429 but mechanism pending; no claim), **AR-4** TTLs, **AR-5** hashing, **AR-7** booking ref, **AR-8** departure edits. |

### API-specific open questions (not invented)

- **Admin monitoring endpoints:** capability approved; **exact admin list path + filtering not pinned** (U6/U7); no `/admin/bookings`/`/admin/payments` invented. 
- **Payment vocabulary:** `INITIATED`/`PAID` pinned; `PAYMENT_FAILED`; admin `PENDING`/`INITIATED`; **exact provider-status mapping** + payment-level naming pending; `MANUAL_REVIEW` not payment status. 
- **`tran_id` vs providerTxnId:** pinned unique + server-generated + lookup; **provider-side ids** (`val_id`,`sessionkey`,`bank_tran_id`) storage not pinned. 
- **Payment retry:** new `INITIATED`; new `tran_id`; hold unaffected; **prior-`INITIATED` handling** + `attemptNumber` not pinned. 
- **`PAYMENT_FAILED` vs `EXPIRED` ordering**; `MANUAL_REVIEW` vs verified-failure ordering. 
- **`POST /bookings` response field** `paymentRedirectUrl` name; exact `meta` fields; `FARE_NOT_SET`/`DUPLICATE_*` code names; **not pinned.** 
- **Resend-confirmation-email endpoint**; `MANUAL_REVIEW` email tracking; **not pinned** (AR-6; AD-9 no outbox). 
- **Password-reset token schema** pending A9; **no `password_reset_tokens` approved.** 
- **Stations collection** + station endpoints; **none in approved model;** needs approval. 
- **Rate-limit details** (AR-2); **idempotency-key header/field**; not pinned. 
- **Role/train/fare interactions on editing; train/route DELETE with bookings;** not invented. 
- **CSRF/cookie exact config** (proposed `SameSite=Lax`, Origin check); **AR-1 domains.** 

**None of the above is treated as approved.**

---

## 22. Documentation validation results + contradictions

### Validation performed

- **Read in order** `AGENTS.md`, `docs/requirements.md`, `docs/USER-JOURNEY.md`, `docs/ARCHITECTURE.md`, `docs/design.md`, **`docs/DATABASE.md`**. No `README`. No application code. No `package.json`. No existing `docs/API.md` or `docs/openapi.yaml`. **Nothing else to validate against code; no tests to run; no checks executed.** 
- **Cross-checked** every pinned endpoint + status + error code against `design.md` §4 (baseline), `ARCHITECTURE.md` §5/§6/§8/§9/§10/§11, `requirements.md`, `USER-JOURNEY.md`, `DATABASE.md` schema. Field names match `DATABASE.md`. 
- **No application code, no migration, no package install.** No cancellation/refund/waitlist/seat-class endpoints. No station/schedule/seats-collection endpoints. No invented business rule, fare value, currency value, seat rule, refund rule, `MANUAL_REVIEW`-resolution, or admin-monitoring path. 
- **Per `AGENTS.md` §10, no `lint`/`typecheck`/`test`/`build`/`db` commands exist;** nothing run. 
- Output produced: **`docs/API.md`** + **`docs/openapi.yaml`** (OpenAPI 3.1). Existing docs **not recreated**; **no existing API documentation updated** (`design.md` §4 remains baseline; nothing contradicts it that requires editing; contradictions reported here). 

### Contradictions found in existing documentation (not silently resolved)

| ID | Conflict | Sources | How contract reads it |
|---|---|---|---|
| **API-C1** | `design.md` §4 has `DELETE /departures` + `PATCH`, but `ARCHITECTURE.md` §8 (U2/AR-8) says until U2 decided refuse `departureAt`/`routeId` edits once any booking + **no departure deletion**; `USER-JOURNEY.md` "Editing a booked departure Blocked" + U2. | `design.md` §4; `ARCHITECTURE.md` §8/AR-8; `USER-JOURNEY.md` U2/3.3/4.4 | baseline endpoints + **guard**; **pending U2/AR-8**; no silent change; no invented rule. |
| **API-C2** | `PAYMENT_FAILED` ambiguous target: `design.md` §3 step 9 "mark `PAYMENT_FAILED`" + `ARCHITECTURE.md` §9 rule 6 "mark `PAYMENT_FAILED`" (don't name entity); `USER-JOURNEY.md` says **booking** `PAYMENT_FAILED`; payment status uses `INITIATED`/`PAID`; `ARCHITECTURE.md` §9 rule-4 names payment→`PAID`; admin `PENDING`/`INITIATED` display. `DATABASE.md` C-5. | `design.md` §3; `ARCHITECTURE.md` §9; `USER-JOURNEY.md` 2.5/4.5; `DATABASE.md`. | booking `PAYMENT_FAILED` + payment `PAYMENT_FAILED` both modeled; exact provider mapping + co-occurrence pending. |
| **API-C3** | `MANUAL_REVIEW` trigger phrasing differs ("paid after expiry + seat unavailable" vs "`EXPIRED` or seats released/no longer held"); `ARCHITECTURE.md` requires hold-active. | `requirements.md` #10; `AGENTS.md`; `design.md` §3; `ARCHITECTURE.md` §9. | reconciled; safe outcome `MANUAL_REVIEW`; ordering pending. |
| **API-C4** | `MANUAL_REVIEW` resolution pending **U5**; `USER-JOURNEY.md` U5 (working-tree edit) says manual refund outside app; no cancellation/refund; no resolution endpoint pinned. | `USER-JOURNEY.md` U5/4.5; `ARCHITECTURE.md`. | no endpoint; no `resolved*`; no transition; no auto-refund. |
| **API-C5** | role casing `OPERATOR`/`ADMIN`/`Passenger`/`Operator`/`Admin` vs lowercase `passenger`/`operator`/`admin`. | `requirements.md`; `USER-JOURNEY.md`. | **lowercase** (`requirements.md` binding). |
| **API-C6** | module name "Route and Station Management" + "Schedule Management" vs approved **`routes`, not `stations`; `departures`, not `schedules`.** | task; `ARCHITECTURE.md`; `DATABASE.md`. | `routes`; no station endpoints; `departures`. |
| **API-C7** | `429 RATE_LIMITED` pinned vs **AR-2** "do not claim rate limiting exists until implemented"; mechanism pending. | `design.md` §4; `ARCHITECTURE.md` §11. | code listed; mechanism pending; intended targets listed. |
| **API-C8** | `design.md` §4 `POST /auth/forgot-password`,`/reset-password` "**if A9 approved**"; not approved. | `design.md` §4; `ARCHITECTURE.md` §5. | `PENDING A9`; not built. |
| **API-C9** | `ARCHITECTURE.md` `AD-*` proposed needing sign-off + pending `AR-*` vs `AGENTS.md` "pending business decisions ask, never guess" + task. | `ARCHITECTURE.md` §0/§14; `AGENTS.md`. | pinned baseline + **pending flagged**; nothing adopted as approved. |
| **API-C10** | Email-notification "module" but no public email endpoints in approved contract; `confirmationEmailSentAt`; resend pending. | `ARCHITECTURE.md` §10; `USER-JOURNEY.md`. | side-effects; no `notifications` collection; `POST /auth/resend-verification`; resend-confirmation pending AR-6. |
| (ref) | `ARCHITECTURE.md` §1 already tracks **C-2** seats-embedded, **C-3** UUID→ObjectId, **C-4** PG→Mongo; `DATABASE.md` §24 has its own C-1…C-18. | `ARCHITECTURE.md` §1; `DATABASE.md` §24. | referenced; numbering separate. |

### Confirmed (not contradictions)

MongoDB Atlas + Mongoose; ObjectId; embedded `seats[100]`; server-issued DB sessions (not JWT); Zod+Mongoose; `/api` base; JSON; `{data,meta}`; error envelope `{error:{code,message,details}}`; pinned 400/401/403/404/409/429/500 + `VALIDATION_ERROR`/`UNAUTHENTICATED`/`FORBIDDEN`/`EMAIL_NOT_VERIFIED`/`NOT_FOUND`/`SEAT_UNAVAILABLE`/`BOOKING_EXPIRED`/`DUPLICATE_REQUEST`/`RATE_LIMITED`/`INTERNAL_ERROR`; page/limit ≤100; integer minor units + `currency`; server-computed `total=fare×seatCount`; fare snapshot; `PENDING_PAYMENT→CONFIRMED` etc.; `INITIATED→PAID/PAYMENT_FAILED`; `providerTxnId` unique; SSLCommerz re-verify; no cancellation/refunds/waitlists/seat-classes; no cron; 100 seats; 10-min hold; `MANUAL_REVIEW`. 

---

## 23. Non-goals (explicitly NOT in this API)

No ticket cancellation; no automatic refunds; no refund workflows/dashboard; no waitlist/queueing; no seat classes/quotas/fare classes; no per-person/per-booking caps; no loyalty/discounts/promo; no multi-leg; no real-time seat maps; no fare editing by operator; no capacity change; no departure/train cancellation (pending A13, no cancellation); no `CANCELLED`/`REFUNDED`/`WAITLISTED` states; no separate station/schedule/seat collections; no PNR/QR invented; no notifications collection; no app code. 

**Role gates restated:** passenger own-only; operator own-train scope; admin full; server-side every request; `404` out-of-scope; verified email for booking. 
