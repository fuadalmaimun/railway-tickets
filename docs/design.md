# Design — MVP

Status: **historical reference**. No application code exists yet.
Companion to `docs/requirements.md` (what to build). The REST contract in §4 remains the baseline. Storage §2 and deployment notes §5 are superseded by `docs/ARCHITECTURE.md` (MongoDB Atlas + Mongoose). A2/A3 are resolved.

Nothing here is approved for implementation until the remaining items in §1 are signed off.

## 1. Remaining critical ambiguities

Each item has a proposed default. **Do not implement a default without confirmation.**

| ID | Question | Why it matters | Proposed default |
|---|---|---|---|
| A1 | What currency, and how is money stored? | Affects every amount and SSLCommerz configuration. | BDT, stored as integer **poisha** (1 BDT = 100 poisha). No floats. |
| A4 | Are departures recurring schedules or concrete dated departures? | Decides whether a recurrence engine is needed. | Concrete `Departure` rows (train + route + datetime). No recurrence engine; admin/operator creates them. |
| A5 | Seat numbering format? | Affects UI and uniqueness. | Integers `1..100` per departure. |
| A6 | What passenger details are collected per seat? | Affects schema and ticket email. | One `passengerName` per seat. No age, gender, or ID number. |
| A7 | Can a train have more than one operator? | Affects the assignment model. | One operator per train (`Train.operatorId`, nullable). An operator can own many trains. |
| A8 | What does "manage seat availability" mean? | Could mean blocking seats or editing capacity. | Block/unblock **unsold** seats for their departures (e.g. maintenance). Capacity stays fixed at 100. |
| A9 | Is password reset in scope? | Users locked out otherwise; not mentioned in the brief. | Include a minimal email-based reset flow. Confirm. |
| A10 | What timezone are departure times in? | Date boundaries and "today" searches. | Store UTC; display and search in `Asia/Dhaka`. |
| A11 | How is the first admin created? | No self-service admin signup. | Seed script / env-provided admin. No public admin registration. |
| A12 | May operators see passenger names for their departures? | Privacy scope. | Read-only manifest (seat + passenger name) for their own departures only. |
| A13 | Is departure cancellation in scope? | Different from ticket cancellation; operational reality. | **Out of scope** for MVP. No departure-cancel status or flow. |

**Resolved:**
- **A2** — 10-minute hold, atomic claim at booking creation, lazy release, no cron.
- **A3** — payment after expiry → `MANUAL_REVIEW`, passenger notified, no alternative seat, no automatic refund.

## 2. Data model

Superseded by `docs/ARCHITECTURE.md` §7. The approved storage is MongoDB Atlas + Mongoose, with seats embedded in each departure for atomic claims.

Do not implement the PostgreSQL/Prisma model that previously lived here. The REST contract in §4 is unaffected.

## 3. Flows

### Search and availability
`GET /departures` returns future departures for a route/date with fare and free-seat count. A seat is free when `status = AVAILABLE AND bookingId IS NULL`. Expired pending bookings are released lazily when availability is read.

### Booking and payment
1. Passenger requests seats for a departure; server re-checks availability and fare.
2. `POST /bookings` (authenticated, email verified): validate seats, load the route fare, compute the total **server-side**.
3. Create the pending booking with `expiresAt = now + 10 minutes`, then claim all selected seats with one atomic update. If the claim fails, delete the pending booking and return `409 SEAT_UNAVAILABLE`.
4. Initiate SSLCommerz with the server-computed amount and a unique transaction ID; store `Payment(INITIATED)`.
5. Redirect the passenger to the gateway.
6. SSLCommerz IPN/callback hits the server. The server **validates the transaction with SSLCommerz** (not the query string), checks amount, currency, and transaction ID.
7. On valid payment: if the booking is still `PENDING_PAYMENT` and unexpired, set `CONFIRMED`, send the Resend confirmation email, and return success. Repeated callbacks are idempotent (already `CONFIRMED` → no-op).
8. If the booking already `EXPIRED` or seats were released: set `MANUAL_REVIEW`, notify the passenger, and do not assign another seat. No automatic refund.
9. Failed/cancelled payment: mark `PAYMENT_FAILED` and release seats.

### Expiry
Pending bookings hold their seats for **10 minutes**. Bookings past `expiresAt` are marked `EXPIRED` and their seats are released **lazily** on availability reads and payment callbacks. No cron job.

### Email verification
Register → hashed, single-use token (24h) → Resend email → `POST /auth/verify-email`. Unverified users can log in but cannot book.

## 4. API contract

Base path `/api`. JSON only. Auth via a server-issued `HttpOnly`, `Secure`, `SameSite=Lax` cookie. All mutations are CSRF-protected (SameSite plus origin check).

### Conventions

- Success: resource JSON, or `{ data, meta }` for lists.
- Error: `{ "error": { "code": "SEAT_UNAVAILABLE", "message": "...", "details": [] } }`.
- List pagination: `?page=1&limit=20` (max 100).
- All prices in responses are server-computed integers plus `currency`.

| HTTP | Code | Meaning |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Malformed/invalid input |
| 401 | `UNAUTHENTICATED` | Missing/invalid session |
| 403 | `FORBIDDEN` / `EMAIL_NOT_VERIFIED` | Role or scope denied / email unverified |
| 404 | `NOT_FOUND` | Unknown resource, or hidden by scope |
| 409 | `SEAT_UNAVAILABLE` / `BOOKING_EXPIRED` / `DUPLICATE_REQUEST` | Booking conflicts |
| 429 | `RATE_LIMITED` | Auth/booking throttling |
| 500 | `INTERNAL_ERROR` | Unexpected failure (no internals leaked) |

### Auth

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/auth/register` | public | Create passenger; send verification email |
| POST | `/auth/verify-email` | public | Consume token |
| POST | `/auth/resend-verification` | public | Re-send (rate-limited) |
| POST | `/auth/login` | public | Set session cookie |
| POST | `/auth/logout` | session | Clear session |
| GET | `/auth/me` | session | Current user |
| POST | `/auth/forgot-password` | public | Send reset link (if A9 approved) |
| POST | `/auth/reset-password` | public | Consume reset token (if A9 approved) |

### Catalog (public)

| Method | Path | Purpose |
|---|---|---|
| GET | `/routes` | List active routes (`?origin=&destination=`) |
| GET | `/departures` | Search (`?routeId=&date=`) with fare and free-seat count |
| GET | `/departures/:id` | Detail: fare, seat map (number + status), train |

### Bookings (passenger)

| Method | Path | Purpose |
|---|---|---|
| POST | `/bookings` | `{ departureId, seats: [{ seatNumber, passengerName }] }` → pending booking + payment redirect URL |
| GET | `/bookings` | Own bookings |
| GET | `/bookings/:id` | Own booking detail (404 for others) |
| POST | `/bookings/:id/payments` | Retry payment for a still-pending booking |

Server ignores any client-supplied price, total, or status.

### Payment callbacks (public, signature/verification required)

| Method | Path | Purpose |
|---|---|---|
| POST | `/payments/sslcommerz/ipn` | Server-to-server notification; verify then update |
| GET | `/payments/sslcommerz/success` | Browser return; verify server-side, then redirect |
| GET | `/payments/sslcommerz/fail` | Mark failed, release seats |
| GET | `/payments/sslcommerz/cancel` | Mark failed, release seats |

### Operator / admin

Shared resources, scoped by RBAC. Operators are restricted to their own trains/departures.

| Method | Path | Passenger | Operator | Admin |
|---|---|---|---|---|
| GET/POST/PATCH/DELETE | `/routes` | — | — | full |
| PUT | `/routes/:id/fare` | — | — | full |
| GET/POST/PATCH/DELETE | `/trains` | — | create/read/edit/delete own created | full |
| POST | `/trains/:id/operator` | — | — | assign |
| GET/POST/PATCH/DELETE | `/departures` | read | own trains only | full |
| POST | `/departures/:id/seats/:seatNumber/block` | — | own departures, unsold only | full |
| POST | `/departures/:id/seats/:seatNumber/unblock` | — | own departures | full |
| GET | `/departures/:id/manifest` | — | own departures (A12) | full |
| GET | `/users` | — | — | full |
| PATCH | `/users/:id/role` | — | — | full |

Backend enforces scope on every request; the UI is never the control.

## 5. Non-functional notes

- **MongoDB Atlas + Mongoose on Vercel:** cache the connection on `globalThis`, use the SRV/pooled connection string, keep `maxPoolSize` small, and disable `autoIndex` in production. See `ARCHITECTURE.md` §7.
- **Secrets:** SSLCommerz and Resend keys are server-only env vars; never exposed to the client.
- **Rate limiting:** login, register, resend-verification, and booking creation.
- **Passwords:** Argon2id (or bcrypt cost ≥ 12). Never log them.
- **Tokens:** verification/reset tokens stored hashed, single-use, expiring.
- **Logging:** no passwords, tokens, full payment payloads, or unnecessary PII.
- **Testing:** unit tests for pricing, seat claiming, status transitions, permission scoping; integration tests against a disposable MongoDB for concurrent seat claims and idempotent IPNs.
- **Deployment:** Vercel + Atlas; no cron. Expiry is lazy only. No other infrastructure.
