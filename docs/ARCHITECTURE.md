# Architecture — MVP

Status: **partially approved**. Confirmed decisions are listed in §0; remaining architecture proposals still need sign-off. No application code exists.
Companions: `docs/requirements.md` (scope), `docs/USER-JOURNEY.md` (role flows), `docs/design.md` (API contract and business-flow notes).

This document follows the **confirmed stack in the current task brief**, which supersedes the older storage decisions. See the contradiction report below.

## 0. Decision status

### Confirmed

| Area | Decision |
|---|---|
| Frontend | Next.js + TypeScript |
| Backend | Node.js + Express.js + TypeScript |
| Database | MongoDB Atlas |
| ODM | Mongoose |
| UI | Tailwind CSS + shadcn/ui |
| Deployment | Vercel-oriented |
| Payment | SSLCommerz (sandbox first) |
| Email | Resend |
| Capacity | 100 seats per scheduled departure, one seat class |
| Booking | Specific seat selection; no per-person limit |
| Seat hold | Atomic claim at booking creation, held for 10 minutes, released lazily; no cron |
| Paid after expiry | `MANUAL_REVIEW`; passenger notified; no alternative seat; no automatic refund |
| Excluded | Cancellation, automatic refunds, refund dashboard, waitlists, seat classes |

### Proposed in this document

These are architecture recommendations, not approved business rules. Each needs sign-off before implementation.

| ID | Proposal |
|---|---|
| AD-1 | One monorepo, two deployables: `apps/web` (Next.js) and `apps/api` (Express), two Vercel projects |
| AD-2 | REST/JSON over HTTPS; no GraphQL, tRPC, microservices, queues, Redis, or Kafka |
| AD-3 | Opaque, database-backed sessions in an `HttpOnly` cookie; not stateless JWTs |
| AD-4 | Embed the 100 seats inside each `departure` document; no separate `seats` collection |
| AD-5 | Claim seats with one atomic single-document update; no read-then-write and no multi-document transaction for booking |
| AD-6 | Snapshot the route fare onto the booking; never accept a client price |
| AD-7 | Wrap SSLCommerz behind a small provider interface so it can be replaced |
| AD-8 | Confirm payments with idempotent, conditional status updates plus a unique provider transaction ID |
| AD-9 | Send Resend email after the database commit; record `confirmationEmailSentAt`; no queue/outbox |
| AD-10 | Validate every request with Zod, then let Mongoose schema validation act as a second layer |
| AD-11 | One JSON error envelope and one central Express error handler |
| AD-12 | Prefer same-site custom domains (`app.` + `api.`) so cookies work without `SameSite=None` |
| AD-13 | Expire unpaid bookings lazily on read and payment callbacks; no cron |
| AD-14 | Disable `autoIndex` in production; create indexes with a one-off script |
| AD-15 | Use `bcryptjs` for portable hashing on Vercel (no native build step) |

### Pending business decisions

`docs/design.md` §1 (A1, A4–A13) and `docs/USER-JOURNEY.md` §6 (U1–U8) remain open. This document does not decide them. A2 and A3 are resolved: 10-minute hold; `MANUAL_REVIEW` after expiry.

## 1. Contradiction report

The storage conflict is resolved: `docs/requirements.md` decision #7 now specifies MongoDB Atlas + Mongoose. Remaining documentation inconsistencies:

| ID | Conflict | Severity | Resolution |
|---|---|---|---|
| C-2 | `docs/design.md` §2 previously defined a separate `Seat` entity. This architecture embeds seats in `departures`. | Design-level | Resolved: design §2 now points here. |
| C-3 | `docs/design.md` uses UUID identifiers; MongoDB uses `ObjectId` (24-hex). U1 already questions the booking reference format. | Minor | Use `ObjectId` internally. If a UUID is required, store a UUID string; no business change. |
| C-4 | `AGENTS.md` §7 used PostgreSQL terms (“FK”, “check”, “row locks”). | Documentation | Updated to MongoDB-appropriate wording. |

The REST contract in `docs/design.md` §4 remains the baseline and is storage-agnostic.

## 2. High-level architecture

```
 Passenger / Operator / Admin
              |
              | HTTPS
              v
   Next.js app  (apps/web, Vercel)
   - pages, seat map, forms, role layouts
   - calls the API with an HttpOnly cookie
              |
              | HTTPS + JSON (same-site)
              v
   Express API  (apps/api, Vercel Function)
   - auth + RBAC, validation, business rules
   - bookings, seats, payments, email
              |
     +--------+---------+------------------+
     |                  |                  |
     v                  v                  v
 MongoDB Atlas      SSLCommerz         Resend
 (Mongoose)         (sandbox)          (transactional email)
```

One request, end to end:

1. Browser requests a page from Next.js.
2. Next.js renders the page and calls the Express API (server-side or from the browser).
3. Express authenticates the session, validates input, applies role/scope checks, and reads or writes MongoDB through Mongoose.
4. For payments, Express creates a pending booking, claims seats atomically, and returns an SSLCommerz redirect URL.
5. SSLCommerz calls the API's IPN endpoint; the API verifies the transaction with SSLCommerz before confirming anything.

Deliberately absent: microservices, message brokers, Redis, background workers, and a separate auth service. A single Express deployable is sufficient for this scope.

## 3. Responsibilities

| Layer | Owns | Must never do |
|---|---|---|
| **Next.js** | Rendering, navigation, forms, seat-map interaction, loading/empty/error states, role-based layouts | Compute prices, decide seat availability, trust payment status, hold secrets, access MongoDB |
| **Express API** | Authentication, authorization, validation, fare lookup, seat claiming, booking state, payment verification, email dispatch | Trust client prices/status, expose stack traces, run long background jobs |
| **MongoDB Atlas** | Durable data, unique indexes, atomic single-document updates, TTL cleanup | Enforce business rules that need multi-step logic |
| **SSLCommerz** | Hosted checkout and transaction records | Be trusted from the browser return URL alone |
| **Resend** | Email delivery | Be a source of booking truth |

## 4. Frontend ↔ backend communication

- **Protocol:** REST over HTTPS, JSON request/response bodies. The contract is `docs/design.md` §4.
- **Auth transport:** `HttpOnly`, `Secure`, `SameSite=Lax` cookie. JavaScript never reads the session token.
- **Credentials:** every fetch uses `credentials: "include"`.
- **Base URL:** `NEXT_PUBLIC_API_URL` (only public config exposed to the browser).
- **Typed client:** one small `lib/api.ts` wrapper that adds the base URL, credentials, JSON headers, timeout, and error normalization. Feature code does not call `fetch` directly.
- **Server components:** public pages (search, departure details) may fetch on the server. Personalized data must not be cached or shared between users.
- **Errors:** the API returns one envelope — `{ error: { code, message, details? } }` — and the client maps codes to UI messages.
- **No direct database access from Next.js.** All reads and writes go through the API.

### Cookie and CORS topology

Two supported layouts:

1. **Preferred — same-site custom domains:** `app.example.com` and `api.example.com`. They share a registrable domain, so `SameSite=Lax` cookies are sent on API calls. CORS still applies (different origins): allow exactly `https://app.example.com`, with credentials.
2. **Fallback — same-origin proxy:** the web project rewrites `/api/*` to the API deployment. Cookies are first-party; CORS disappears. This adds a proxy hop.

Avoid relying on `*.vercel.app` for auth: each subdomain is treated as a separate site, so `SameSite=Lax` cookies will not be sent. That would force `SameSite=None`, which needs CSRF tokens.

## 5. Authentication, sessions, and authorization

### Flow

1. **Register** → validate input → hash password → create unverified user → store a hashed verification token → send Resend email.
2. **Verify email** → consume a single-use, expiring token → set `emailVerifiedAt`.
3. **Login** → verify password → create a new session → set the cookie (rotate on every login).
4. **Every request** → hash the cookie token → look up the session → load the user → attach `{ userId, role, emailVerified }` to the request.
5. **Logout** → delete the session document → clear the cookie.

### Session model

- Random 256-bit token in the cookie; only its SHA-256 hash is stored in `sessions`.
- `expiresAt` with a TTL index. Auth still checks `expiresAt` explicitly; TTL cleanup is not exact.
- Session lifetime is a **proposed** 7 days (technical choice, not a business rule).
- Role is read from the user document on each request, so admin role changes take effect immediately.
- No JWT: revocation, logout, and role changes are simpler and safer with database sessions.

### Middleware chain

`requireAuth` → `requireVerifiedEmail` (booking only) → `requireRole(...)` → resource scope check.

- **Passenger:** may act only on their own bookings (`booking.userId === req.user.id`).
- **Operator:** train CRUD only where `train.createdBy` is the caller; departures only where `departure.trainId` belongs to a train whose `operatorId` is the caller (operator-created trains set `operatorId = createdBy`).
- **Admin:** unrestricted.

Scope checks load the resource and compare ownership on the server. A hidden button is not a control. Out-of-scope resources return **404**, not **403**, to avoid leaking existence.

### Passwords and tokens

- `bcryptjs` cost 12 (AD-15). Argon2id is stronger but adds a native dependency; revisit if desired.
- Verification tokens: 32 random bytes, stored hashed, single-use, 24-hour expiry (**proposed**).
- Password reset is **Pending A9**; do not build it until approved.

## 6. Access boundaries

| Capability | Passenger | Operator | Admin |
|---|---|---|---|
| Register / verify / login | yes | yes (account created by admin flow — Pending U4) | yes |
| Search routes/departures | yes | yes | yes |
| View seat map | yes | own departures | all |
| Create booking / pay | own only | no | no |
| View bookings | own only | manifest for own departures — Pending A12 | all |
| Block/unblock unsold seats | no | own departures | all |
| Create/edit departures | no | own trains — exact CRUD Pending U3 | all |
| Set fares | no | no | yes |
| Manage routes/trains | no | create/read/edit/delete own created trains | yes |
| Manage users/roles | no | no | yes |
| Monitor payments | own bookings | no | all |

Next.js route guards are UX only. Every API route repeats the check.

## 7. MongoDB and Mongoose

### Connection management (serverless-critical)

- One cached connection promise on `globalThis`, reused across warm invocations.
- `maxPoolSize` small (about 5–10) because each serverless instance has its own pool.
- `serverSelectionTimeoutMS` around 5 seconds; fail fast rather than hang.
- `bufferCommands: false`; connect in middleware and await before handling.
- Never call `mongoose.disconnect()` per request.
- Never call `app.listen()` in the Vercel entry point.
- `autoIndex: false` in production; build indexes with a script.
- Model registration guard (`mongoose.models.X ?? mongoose.model(...)`) to survive hot reload.

### Collections

| Collection | Key fields | Indexes |
|---|---|---|
| `users` | email, passwordHash, fullName, role, emailVerifiedAt | unique `email` |
| `sessions` | tokenHash, userId, expiresAt | unique `tokenHash`; TTL `expiresAt`; `userId` |
| `email_verification_tokens` | tokenHash, userId, expiresAt, usedAt | unique `tokenHash`; TTL `expiresAt`; `userId` |
| `routes` | origin, destination, active | unique `(origin, destination)` |
| `trains` | code, name, createdBy, operatorId | unique `code`; `createdBy`; `operatorId` |
| `departures` | trainId, routeId, departureAt, seats[100] | unique `(trainId, departureAt)`; `(routeId, departureAt)` |
| `fares` | routeId, amountMinor, currency | unique `routeId` |
| `bookings` | userId, departureId, status, fare snapshot, seats[], expiresAt | `(userId, createdAt)`; `(status, expiresAt)`; `(departureId, status)` |
| `payments` | bookingId, provider, providerTxnId, amountMinor, status | unique `providerTxnId`; `bookingId` |

### Embed vs reference

- **Embed seats in a departure.** Exactly 100 small subdocuments. This keeps a multi-seat claim atomic in one document and avoids multi-document transactions.
- **Embed booked seat lines in a booking.** They are an immutable snapshot (seat number, passenger name, price).
- **Reference users, trains, routes, departures, and payments.** They are queried independently and can grow.
- No separate `seats` collection. `docs/design.md` §2’s `Seat` entity is superseded.

### Validation and lifecycle

- Zod validates params, query, and body before any Mongoose call.
- Mongoose enforces required fields, enums, trims/lowercases email, and numeric bounds.
- Never pass `req.body` directly into a query; this prevents operator injection.
- Money is an integer in minor units plus an explicit `currency`. Currency is **Pending A1**.
- All timestamps are UTC (`timestamps: true`). Display timezone is **Pending A10**.
- Index creation: `npm run db:indexes` calls `syncIndexes()` once per environment, not on cold start.

## 8. Booking and seat availability

### Seat shape inside a departure

Each departure document contains exactly 100 seats:

| Field | Meaning |
|---|---|
| `number` | 1–100 (**format Pending A5**) |
| `status` | `AVAILABLE` or `BLOCKED` |
| `bookingId` | `null`, or the booking currently holding/selling the seat |

A seat is free only when `status = AVAILABLE` **and** `bookingId = null`. “Booked” is derived from `bookingId`, so no third status is needed.

### Atomic multi-seat claim

1. Validate the requested seat numbers: unique, within 1–100, count ≥ 1.
2. Run **one** `findOneAndUpdate` on the departure:
   - Filter: the departure ID, and **no** requested seat is already blocked or held. In Mongo terms, the `seats` array must not contain an element whose `number` is in the requested set and whose `status` is not `AVAILABLE` or whose `bookingId` is not null.
   - Update: set `bookingId` on the matching array elements, using `arrayFilters` for the requested numbers.
3. If the update matches nothing, at least one seat was taken → **409 `SEAT_UNAVAILABLE`**. Nothing is partially claimed.
4. If it matches, all requested seats are now held by this booking.

This is the duplicate-booking defense: MongoDB guarantees single-document atomicity, so two concurrent requests cannot both win. There is no read-then-write window, no row lock, and no overselling.

### Booking creation sequence

1. Authenticate, require verified email.
2. Load the departure, its route, and the route’s fare. If no fare exists, refuse the booking (no invented price).
3. Compute `totalMinor = fare × seatCount` on the server.
4. Insert a `PENDING_PAYMENT` booking with `expiresAt = now + 10 minutes`, a fare snapshot, and the seat/passenger lines.
5. Claim the seats with the atomic update above.
6. If the claim fails, delete the just-created pending booking and return 409.
7. Create the payment attempt and return the SSLCommerz redirect URL.

If the process dies between steps 4 and 5, the booking has no seats and expires harmlessly.

### Expiry and release

- A pending booking holds its seats for **10 minutes** from creation.
- A pending booking past `expiresAt` is expired **conditionally** (`status: PENDING_PAYMENT` in the filter), so it cannot race with a payment confirmation.
- Release seats with one update: clear `bookingId` where it equals the expired booking’s ID.
- Run lazily before availability reads and on payment callbacks. **No cron job.**
- Release is idempotent: clearing an already-clear `bookingId` is harmless.
- If payment is verified after expiry and the seat is no longer held: set `MANUAL_REVIEW`, notify the passenger, and do not assign another seat. No automatic refund.

### Operator seat blocking

- Block: set `BLOCKED` only where `bookingId` is null.
- Unblock: set `AVAILABLE` only where `bookingId` is null.
- A sold seat can never be blocked or altered.
- Capacity is fixed at 100; operators cannot add or remove seats.

### Editing departures

**Pending U2.** Editing a departure that already has bookings can strand passengers. Until decided, the API must refuse edits to `departureAt`/`routeId` once any booking exists, and must not offer departure deletion.

## 9. Payment architecture

### Provider abstraction

A small internal interface isolates SSLCommerz:

- `initiate(booking, amount, currency, callbackUrls) → redirectUrl`
- `verify(transactionId) → { status, amount, currency, providerTxnId }`

The rest of the system depends on this interface, not on SSLCommerz response shapes.

### Initiation

1. Server has already computed the amount and created the pending booking.
2. Generate a unique `tran_id`; create a `payments` document with status `INITIATED`.
3. Call SSLCommerz with server-side credentials and the server amount.
4. Return the gateway URL to the browser. The browser never supplies an amount.

### Callbacks (IPN and browser return)

- **IPN:** `POST /payments/sslcommerz/ipn`, form-urlencoded.
- **Browser:** `GET .../success`, `/fail`, `/cancel`.

Rules:

1. Never confirm from query parameters alone.
2. Look up the payment by `tran_id`; reject unknown transactions.
3. Call SSLCommerz’s validation API and check status, amount, currency, and transaction ID against the stored payment and booking.
4. Confirm idempotently: update the payment to `PAID` (unique `providerTxnId`), then conditionally move the booking `PENDING_PAYMENT → CONFIRMED`.
5. Repeated callbacks are no-ops once confirmed.
6. On a verified failure, mark `PAYMENT_FAILED` and release seats.
7. If payment is valid but the booking is `EXPIRED` or the seats are no longer held, set `MANUAL_REVIEW`, notify the passenger, and do not assign another seat. Never auto-confirm, never auto-refund, and never promise a seat.

**Security note:** `/fail` and `/cancel` are browser-reachable. Do not release another user’s seats because someone opened a URL. Require an authenticated owner session for state changes from browser callbacks, or verify the transaction with SSLCommerz first. A failure callback that cannot be verified changes nothing.

### Idempotency and ordering

- `providerTxnId` is unique.
- Status changes use conditional filters, not blind writes.
- Payment is marked `PAID` before the booking is confirmed; if the booking update loses a race with expiry, the result is `MANUAL_REVIEW`, which is the safe outcome.
- No multi-document transaction is required. If one is added later, it must wrap the payment and booking updates together.

## 10. Email notifications

Provider: Resend, called only from the backend.

| Trigger | Email | Notes |
|---|---|---|
| Registration | Verify email | Token link; resend is rate-limited |
| Resend verification | Verify email | Invalidates nothing unless a new token is issued |
| Booking confirmed | Confirmation / digital ticket | After the DB commit; includes booking ID, train, route, departure, seats, names, total |
| Paid after expiry (`MANUAL_REVIEW`) | Review notice | No seat assigned; no automatic refund; support will follow up |

- **Idempotency:** set `confirmationEmailSentAt` only after a successful send. A repeated IPN does not resend.
- **Failure:** email failure must not roll back a confirmed booking. Log a safe error, keep the booking confirmed, and allow a resend from the booking page. No cron sweep.
- **Serverless:** await the send with a short timeout; do not rely on fire-and-forget work after the response.
- **Setup:** verify the sending domain in Resend (SPF/DKIM) and use a no-reply sender.
- **Privacy:** no passwords, tokens, or payment payloads in email or logs.

## 11. Errors, validation, and security boundaries

### Validation layers

1. **Zod** at the route boundary: body, query, params, and ObjectId format.
2. **Mongoose** schema validation as defense in depth.
3. **Service-level invariants:** fare exists, seats belong to the departure, status transitions are allowed.

### Error handling

- One `AppError` type with an HTTP status and a stable code.
- One central error middleware; async handlers wrapped so rejections reach it.
- Mapping: duplicate key → 409; Mongoose validation → 400; invalid ObjectId → 400; unknown → 500 with a generic message.
- Error envelope matches `docs/design.md` §4.
- Log the request ID and the internal cause; never return stack traces, Mongo errors, or internal IDs.

### Security controls

| Control | Implementation |
|---|---|
| Transport | HTTPS only (Vercel), HSTS |
| Headers | Helmet |
| CORS | Exact web origin, credentials allowed; no wildcard |
| Cookies | `HttpOnly`, `Secure`, `SameSite=Lax` (same-site domains) |
| CSRF | SameSite plus `Origin` check on state-changing requests |
| Sessions | Random token, hashed at rest, rotated on login, revocable |
| Passwords | `bcryptjs` cost 12; never logged |
| Input | Zod + Mongoose; reject unknown fields; no raw query objects |
| Mongo | Least-privilege Atlas user; TLS; strong password; no client access |
| Payment | Server-side amount; provider verification; idempotent updates |
| Secrets | Server-only env vars; only `NEXT_PUBLIC_API_URL` is public |
| Logging | No PII, tokens, passwords, or full payment payloads |
| Enumeration | Generic login failure message |

**Rate limiting:** in-memory counters do not work reliably across serverless instances, and Redis is excluded. Options: a small Mongo-backed fixed-window counter for login/register/resend/booking, Vercel’s paid protections, or accepting the risk. **Pending AR-2.** Do not claim rate limiting exists until one option is implemented.

## 12. Development and production

### Local development

- pnpm workspace at the repo root.
- `apps/web` on port 3000; `apps/api` on port 4000 (`tsx watch`).
- Next.js rewrites `/api/*` to `http://localhost:4000/api/*` in development, so cookies stay first-party.
- MongoDB: local Docker `mongo:7` or a dedicated Atlas dev cluster. Never point dev at production.
- `.env.example` documents every variable; real `.env` files are git-ignored.
- Seed script creates an admin (**A11 pending**), routes, trains, fares, and sample departures.
- Commands: `dev`, `build`, `lint`, `typecheck`, `test`, `db:indexes`, `db:seed`.

### Vercel deployment

Two projects from one repository:

| Project | Root | Runtime |
|---|---|---|
| Web | `apps/web` | Next.js |
| API | `apps/api` | Vercel Function running Express |

- **Express entry:** `api/index.ts` exports the app. `src/server.ts` calls `listen` only for local development.
- **Routing:** `apps/api/vercel.json` rewrites all paths to the single function. Verify in the first deployment spike that the original path is preserved (`req.originalUrl`); if Vercel rewrites it, adjust the Express mount accordingly.
- **Monorepo:** enable “include files outside the root directory” if `packages/shared` is used.
- **Regions:** run functions close to the Atlas cluster.
- **No cron:** booking expiry and seat release are lazy only. Do not add a cron job.
- **Environments:** separate Atlas databases and SSLCommerz/Resend credentials for dev, staging, and production.

### Express-on-Vercel compatibility notes

| Concern | Handling |
|---|---|
| No long-running server | Export the app; never `listen` in production |
| Cold starts | Cache the Mongo connection on `globalThis` |
| In-memory state | Do not store sessions, rate limits, or carts in memory |
| Function timeout | Keep requests short; set timeouts on SSLCommerz/Resend calls |
| Body size | Default limit is small; keep JSON tiny (no uploads) |
| Body parsing | `express.json()` plus `express.urlencoded()` for IPN |
| Proxy/IP | `app.set("trust proxy", 1)`; `req.ip` is the proxy IP |
| Filesystem | Read-only; no local uploads or temp files |
| Background work | Await email/payment work; no cron; lazy sweeps only |
| WebSockets | Not supported; not needed |
| Logs | Ephemeral Vercel logs; no PII |

### MongoDB Atlas

- Vercel functions have dynamic IPs; Atlas network access is usually `0.0.0.0/0` with a strong, least-privilege user. Vercel Secure Compute (paid) is the alternative.
- Use the pooled/SRV connection string, TLS on by default.
- Enable backups and alerts on the production cluster.
- Keep the cluster in the same region as the functions.
- TTL indexes are approximate (about once per minute); always check `expiresAt` in code.

## 13. Recommended folder structure

```
railway-ticket-express/
├── apps/
│   ├── web/                         # Next.js + TypeScript
│   │   ├── app/
│   │   │   ├── (public)/            # home, search, departure details
│   │   │   ├── (auth)/              # login, register, verify
│   │   │   ├── (passenger)/         # bookings, checkout, ticket
│   │   │   ├── (operator)/          # assigned trains, departures, seats
│   │   │   ├── (admin)/             # users, routes, trains, fares, monitoring
│   │   │   ├── layout.tsx
│   │   │   └── globals.css
│   │   ├── components/
│   │   │   ├── ui/                  # shadcn/ui primitives
│   │   │   ├── seat-map/
│   │   │   └── forms/
│   │   ├── lib/
│   │   │   ├── api.ts               # typed fetch wrapper
│   │   │   ├── auth.ts
│   │   │   └── format.ts
│   │   ├── hooks/
│   │   ├── types/
│   │   ├── middleware.ts            # UX redirects only
│   │   ├── next.config.ts
│   │   └── package.json
│   └── api/                         # Express + TypeScript
│       ├── api/
│       │   └── index.ts             # Vercel entry: exports app
│       ├── src/
│       │   ├── app.ts               # express app assembly
│       │   ├── server.ts            # local listen only
│       │   ├── config/              # env parsing
│       │   ├── models/              # one Mongoose model per file
│       │   ├── routes/              # auth, catalog, bookings, payments, admin
│       │   ├── controllers/
│       │   ├── services/            # booking, seat, payment, email
│       │   ├── middleware/          # auth, rbac, validate, errors
│       │   ├── validators/          # Zod schemas
│       │   ├── lib/                 # db, sslcommerz, resend, tokens, password
│       │   └── utils/
│       ├── tests/
│       ├── vercel.json
│       └── package.json
├── packages/
│   └── shared/                      # types, Zod schemas, enums, error codes
│       └── src/
├── docs/
├── pnpm-workspace.yaml
└── package.json
```

Keep `shared` small: API types, enums, and request schemas. Do not put server-only code there.

## 14. Pending architecture questions

| ID | Question | Proposed default |
|---|---|---|
| AR-1 | Custom domains or `*.vercel.app`? | Custom same-site domains; proxy fallback |
| AR-2 | Rate limiting without Redis? | Mongo-backed counter for auth/booking endpoints |
| AR-3 | Atlas tier/region? | Smallest tier that meets backups/latency; same region as functions |
| AR-4 | Session and token lifetimes? | 7-day session, 24-hour verification token |
| AR-5 | Password hashing library? | `bcryptjs` cost 12 |
| AR-6 | Email retry policy? | Retry on resend request; no cron sweep |
| AR-7 | Booking reference format? | `ObjectId` until U1 decides |
| AR-8 | Departure edits with bookings? | Block until U2 is decided |

Business decisions remain: A1 and A4–A13 in `docs/design.md` §1 and U1–U8 in `docs/USER-JOURNEY.md` §6. A2/A3 are resolved (10-minute hold; `MANUAL_REVIEW`).

## 15. Out of scope

No cancellation, automatic refunds, refund dashboard, waitlists, seat classes, per-person limits, microservices, Redis, Kafka, queues, or real-time seat maps. Do not add infrastructure for them.
