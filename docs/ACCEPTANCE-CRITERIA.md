# Acceptance Criteria — MVP

Status: **acceptance-criteria document**. No application code exists; this document specifies testable behavior only. It does **not** implement, scaffold, or verify anything, and it does not approve pending decisions.

Criteria are written in **Given-When-Then (GWT)**. Everything asserted here is traceable to an **approved** source; anything not pinned is flagged **PENDING** with its existing ID and must be confirmed before implementation (`AGENTS.md` §0/§3/§11; `docs/requirements.md` "Remaining ambiguities"; `docs/USER-JOURNEY.md` §6; `docs/ARCHITECTURE.md` §0/§14; `docs/design.md` §1; `docs/DATABASE.md` §24–25; `docs/API.md` §21–22). **Nothing is invented; no proposed default is treated as approved.** Only **A2** (10-minute hold) and **A3** (`MANUAL_REVIEW` after expiry) among the `design.md` §1 questions are **resolved**.

---

## 0. Scope, sources, and how to read this document

### Source-of-truth ordering (per `AGENTS.md` §0/§1)

1. `docs/requirements.md` — approved scope, roles, constraints, finalized decisions (**binding**; source of truth for *what*).
2. `docs/USER-JOURNEY.md` — role journeys, success/failure/empty states, pending **U\*** items (not approved until confirmed).
3. `docs/ARCHITECTURE.md` — confirmed stack + system design + security boundaries; **AD-\*** are proposals; **AR-\*** are pending.
4. `docs/design.md` — API contract + business-flow notes; §4 REST contract is the **baseline**; storage §2 + deployment §5 **superseded** by `ARCHITECTURE.md`; §1 pending **A\*** not approved.
5. `docs/DATABASE.md` — MongoDB Atlas + Mongoose schema; pinned names/enums; §24 contradictions; §25 unresolved.
6. `docs/API.md` + `docs/openapi.yaml` — REST contract companion to `design.md` §4; pinned codes; §21 unresolved; §22 contradictions. **No new business rule is introduced here.**
7. `AGENTS.md` — rules (`AGENTS.md`).

### Feature map (12 MVP features requested)

| # | Feature | Section | Built on |
|---|---|---|---|
| 1 | Authentication | §1 | `requirements.md` #6; `ARCHITECTURE.md` §5; `USER-JOURNEY.md` §1; `design.md` §3/§4 |
| 2 | Roles | §2 | `requirements.md` §Roles; `ARCHITECTURE.md` §5/§6; `USER-JOURNEY.md` §0/§1.4 |
| 3 | Train Search | §3 | `requirements.md` §In scope; `USER-JOURNEY.md` §2.1–2.2; `design.md` §3/§4 |
| 4 | Train Management | §4 | `requirements.md` #1/#8; `USER-JOURNEY.md` §4.3/§4.4; `design.md` §4; `DATABASE.md` |
| 5 | Seat Selection | §5 | `requirements.md` §Constraints/finalized #3; `USER-JOURNEY.md` §2.2–2.4; `ARCHITECTURE.md` §8 |
| 6 | 10-minute Seat Hold | §6 | `requirements.md` finalized #9; `AGENTS.md` §7; `ARCHITECTURE.md` §8; `DATABASE.md` §16–18; **A2 resolved** |
| 7 | Booking | §7 | `requirements.md` Booking rules; `ARCHITECTURE.md` §8; `design.md` §3/§4; `DATABASE.md` §12; `USER-JOURNEY.md` §2.5–2.7 |
| 8 | SSLCommerz Payment | §8 | `requirements.md` #4/finalized #4; `ARCHITECTURE.md` §9; `design.md` §3/§4; `DATABASE.md` §13/§20–22; `AGENTS.md` §7 |
| 9 | Email | §9 | `requirements.md` #5/finalized #5; `ARCHITECTURE.md` §10; `USER-JOURNEY.md` §1.1/1.2/2.6; `DATABASE.md` §4/§5/§12 |
| 10 | Passenger | §10 | `requirements.md` §Roles; `USER-JOURNEY.md` §1/§2 |
| 11 | Operator | §11 | `requirements.md` §Roles/finalized #8; `USER-JOURNEY.md` §3; `ARCHITECTURE.md` §5/§6/§8 |
| 12 | Admin | §12 | `requirements.md` §Roles/finalized; `USER-JOURNEY.md` §4; `ARCHITECTURE.md` §5/§6; `design.md` §4 |

### Notation

- **GWT scenario.** Each scenario has a stable ID `AC-<FEATURE>-<nn>`, a type, and `Given` / `When` / `Then` (+ optional `And`). Types:
  - **success** — approved happy path.
  - **failure** — system/user error, rejected attempt, or safe negative outcome (nothing invented; no false success).
  - **validation** — input/field rule; nothing saved on invalid input.
  - **authorization** — authentication + role + scope + ownership enforcement.
  - **edge** — important boundary/concurrency/replay/duplicate/empty case.
- **PENDING `X`.** Behavior depends on an unresolved decision `X` (`A1,A4–A13`, `U1–U8`, `AD-*`, `AR-*`, `C-*`, removing-last-admin, etc.). The criterion pins only the **approved invariant**; the exact rule/code/path/message is **not** asserted. Confirm before building the affected part. (`AGENTS.md` §3: never guess; no "reasonable default" for booking/money.)
- **PROPOSED.** Documented in `design.md`/`ARCHITECTURE.md`/`USER-JOURNEY.md` as a proposed default that is **not approved**; restated for traceability, not pinned.
- **NOT PINNED.** Approved capability but exact path/field/code/string not fixed by any approved doc.

### Cross-cutting invariants (apply to **every** feature; restated from `AGENTS.md` §6–7 + `ARCHITECTURE.md` §11 + `design.md` §4)

These hold for all scenarios below; individual scenarios add feature-specific rules.

1. **Server is the only authority.** Never trust client-supplied `price`, `total`, `fare`, `amount`, `amountMinor`, `totalMinor`, `currency`, `seat status`, `bookingId`, `status`, `paymentStatus`, `role`, `userId`, `providerTxnId`, `operatorId` (unless admin + validated), `expiresAt`, or payment result. Recompute fare + availability + total server-side at the moment of booking. Identity comes from the server session, never the body. (`AGENTS.md` §7; `requirements.md` Booking rules.)
2. **Server-side authorization on every request.** `requireAuth → requireVerifiedEmail` (booking only) `→ requireRole(...) → resource scope`. Hiding UI is not access control. Role read **live** from the user document per request. Exactly one role. (`ARCHITECTURE.md` §5; `USER-JOURNEY.md` §1.4/§5.)
3. **404 vs 403.** Unknown resource **or** out-of-scope/owned-by-other → **404 `NOT_FOUND`** (don't leak existence). Authenticated but wrong role / not permitted action → **403 `FORBIDDEN`**. Missing/invalid/expired session → **401 `UNAUTHENTICATED`**. Unverified booking → **403 `EMAIL_NOT_VERIFIED`**. (`ARCHITECTURE.md` §5; `design.md` §4.)
4. **Validation at the boundary.** Zod-style validation of params/query/body + ObjectId format; **reject unknown fields**; no raw body into DB queries (no operator injection); invalid ObjectId → **400 `VALIDATION_ERROR`**; Mongoose schema validation as second layer; service-level invariants; nothing saved on invalid input. (`AGENTS.md` §6; `ARCHITECTURE.md` §11; `design.md` §4.)
5. **One error envelope.** `{ "error": { "code", "message", "details?" } }`. Safe message; **no stack traces, no Mongo errors, no internal IDs, no secrets/PII**; log request id + safe cause server-side. Pinned codes: `VALIDATION_ERROR`(400), `UNAUTHENTICATED`(401), `FORBIDDEN`(403), `EMAIL_NOT_VERIFIED`(403), `NOT_FOUND`(404), `SEAT_UNAVAILABLE`(409), `BOOKING_EXPIRED`(409), `DUPLICATE_REQUEST`(409), `RATE_LIMITED`(429), `INTERNAL_ERROR`(500). `FARE_NOT_SET` + `DUPLICATE_*` **names NOT PINNED**; `MANUAL_REVIEW` is a **booking status, not an error**. (`design.md` §4; `ARCHITECTURE.md` §11; `API.md`.) Exact duplicate code + remaining names PENDING.
6. **Rate limiting.** `429 RATE_LIMITED` code pinned; intended on login/register/resend-verification/booking (`design.md` §5; `USER-JOURNEY.md` §1.2/1.3); **mechanism PENDING AR-2**; **do not claim rate limiting exists** until implemented; no Redis; no in-memory serverless; no `rate_limits` approved. (`ARCHITECTURE.md` §11.)
7. **CSRF + sessions.** Session cookie `HttpOnly`, `Secure`, `SameSite=Lax`; server-issued; **not JWT**; opaque random token; only **SHA-256 hash** stored; rotated on login; revocable; `expiresAt` checked in code; logout deletes; role changes immediate. **SameSite + Origin check** on all state-changing requests. **CORS exact origin + credentials; no wildcard.** Cookie name + exact CSRF/cookie config PENDING; domains **AR-1**; lifetimes **AR-4**; session model **AD-3**. (`ARCHITECTURE.md` §4/§5/§11; `design.md` §4.)
8. **Explicit booking/payment transitions.** No arbitrary status writes; **conditional single-document atomic updates**; explicit state machine (`PENDING_PAYMENT|CONFIRMED|EXPIRED|PAYMENT_FAILED|MANUAL_REVIEW`; `INITIATED|PAID|PAYMENT_FAILED`; `AVAILABLE|BLOCKED` + `bookingId`). No `CANCELLED`, no `REFUNDED`, no `WAITLISTED`. (`AGENTS.md` §7; `DATABASE.md` §12/§21; `design.md`.)
9. **Money.** Integer **minor units**, no floats; explicit `currency`; server-computed; names `amountMinor`,`totalMinor`,`fareSnapshot`,`priceMinor`; `totalMinor = fare × seatCount`; **fare snapshotted**; later fare changes don't alter existing bookings; **no fare → booking blocked; no invented price.** **Currency value PENDING A1** (BDT + poisha **PROPOSED**, not approved); don't hardcode. (`AGENTS.md` §7; `requirements.md` finalized #1.)
10. **Time.** Store **UTC**; ISO-8601 `...Z`; no server-local time; no client-set timestamps; 10-minute hold length is an **approved constant** read from approved config; **no per-record hold field; no hold extension** approved; **display/search timezone PENDING A10** (Asia/Dhaka **PROPOSED**); travel-date boundary PENDING A10. (`AGENTS.md` §7; `ARCHITECTURE.md` §7.)
11. **Secrets.** Passwords hashed (algorithm **PENDING AR-5**; `bcryptjs` cost-12 **PROPOSED**; `design.md` §5 Argon2id-or-bcrypt≥12); never logged/stored plaintext; verification/reset tokens **hashed, single-use, expiring**; `passwordHash`, session token, raw verification token, full payment payloads, card data never returned or logged; provider secrets server-only; no PII in logs/email. (`AGENTS.md` §6–7; `ARCHITECTURE.md` §5/§10/§11.)
12. **Idempotency.** Safe GETs; repeated submits/callbacks idempotent; one booking per successful claim; no duplicate charge/seats/email; duplicate unique resource → **409 `DUPLICATE_REQUEST`** (or duplicate-key→409); unknown `tran_id` rejected; no invented `Idempotency-Key`. (`USER-JOURNEY.md` §5; `ARCHITECTURE.md` §9; `design.md` §4.)
13. **Honest output.** No fake confirmation/ticket; unconfirmed bookings shown with real status; `MANUAL_REVIEW` shown; provider-unavailable → status unavailable, no guessing; no invented PNR/QR/ticket format (**U1**/**AR-7** PENDING); no invented success. (`USER-JOURNEY.md` §2.6/§5/§4.5; `AGENTS.md`.)
14. **No destructive/unapproved action.** No cancellation; no automatic refunds; no refund dashboard; no waitlist; no seat classes/quotas; no per-person/per-booking cap; no capacity change; no fare edit by operator; no operator access to fares/users/other trains; no public admin registration; no cron for holds; no real-time seat maps; no multi-leg; no discounts/promo. (`requirements.md` §Out of scope; `AGENTS.md` §0.)

### Binding non-goals (restated; **not** implemented, not scaffolded)

- **No ticket cancellation.** No `CANCELLED` booking/payment state; no cancel endpoint; no cancelled-departure inference. (Cancellation `A13` for **departures** is separate, **proposed-out-of-scope**, **PENDING**, and also not built; nothing cancelled.)
- **No automatic refunds. No refund workflows. No refund dashboard. No `REFUNDED`/`REFUND_*`.** Any **manual** refund happens **outside the application**. (`requirements.md`; `USER-JOURNEY.md` §4.5; `AGENTS.md`.)
- **No waitlist / queueing.** Full departure → no booking; no hold for waitlisted; no `WAITLISTED`.
- **No seat classes / quotas / fare classes.** One seat class; `AVAILABLE|BLOCKED` + `bookingId` only.
- **No per-person or per-booking ticket cap.** Only availability limits count; **max 100 seats per scheduled departure** (fixed; capacity not editable; not raised without approval).
- **No loyalty/discounts/promo; no multi-leg; no real-time seat maps; no fare editing by operator; no dynamic capacity.**
- **No invented business rules.** No invented fares, currency value, cancellation windows, refund rules, baggage/identity/age rules, seat-numbering approval, recurrence, station master data, admin monitoring paths, `MANUAL_REVIEW` resolution, provider-status mapping, or payment idempotency-key. (`AGENTS.md` §3; `requirements.md`.)

### Universal acceptance checks (apply across every feature; not separately repeated per scenario)

- Server-side role + scope + ownership re-checked on the request; no reliance on hidden UI. (See §0 cross-cutting invariants.)
- No secret/PII/full-payment leakage in responses, logs, or email; `passwordHash` never returned.
- Unknown fields rejected; invalid ObjectId → 400; nothing saved on validation failure; no client-set status/price/role/identity.
- Concurrency-safe where seats/money are involved; idempotent where replay is possible.
- UTC stored; integer minor-unit money; explicit currency; currency value **A1 PENDING**.
- No cancellation / refund / waitlist / seat-class behavior anywhere.

---

## 1. Authentication  (`AC-AUTH`)

**Scope.** Email/password accounts; **mandatory email verification before booking**; server-issued sessions; login/logout; current-user; verification + resend; **no public admin registration**; no password-reset unless **A9** approved. Stack providers: verification email via **Resend**; sessions **server-issued**. (`requirements.md` #6; `ARCHITECTURE.md` §5; `USER-JOURNEY.md` §1; `design.md` §3/§4.)

**Approved roles & creation.** Self-registration creates **`passenger` only**. `operator`/`admin` are created/promoted by admin flows — **operator creation vs promotion PENDING U4**; **first admin seed/env PENDING A11**; no public admin signup. (No invented admin-create endpoint; promotion can use role change.)

**Pending.** **A9** password reset (not built unless approved); **A11** first admin; **U4**; **AR-4** session + verification-token lifetimes (**7d session / 24h token PROPOSED**, not approved); **AR-2** rate limiting; **AD-3** session model; **C-4** unverified-login (proposal); verification token TTL value; exact duplicate code; password strength policy not pinned. Cross-ref `docs/API.md` §2/§21; `docs/DATABASE.md` §4/§5/§25.

### Registration

#### `AC-AUTH-01` (success — register unverified passenger)
- **Given** a visitor not logged in,
- **When** they submit valid `{ fullName, email, password }` to register,
- **Then** the server validates, creates an **unverified `passenger`** account (`emailVerifiedAt = null`, `role = 'passenger'`), stores a **hashed** password (never plaintext; algorithm **AR-5 PENDING**), sends a **verification email** (Resend; hashed single-use token; `email_verification_tokens`; expiry **AR-4 PENDING**, 24h **PROPOSED**),
- **And** responds with success ("check your email"; **`passwordHash` never returned**; no session token returned; no auto-login asserted).
- **Source:** `USER-JOURNEY.md` 1.1; `ARCHITECTURE.md` §5/§10; `design.md` §4. *(Success message wording/level pinned in journey; exact API shape `NOT PINNED`.)*

#### `AC-AUTH-02` (failure — email already registered)
- **Given** an account already exists with that email,
- **When** registration is submitted with the same email (any case; email `lowercase` + `trim`),
- **Then** no duplicate account is created; error **409 `DUPLICATE_REQUEST`** (existing duplicate code **not fully pinned**; unique-`email` violation → 409); **nothing saved**. User-facing "This email is already registered." (`USER-JOURNEY.md` 1.1.)
- **Source:** `requirements.md`; `ARCHITECTURE.md` §11; `DATABASE.md` §3.

#### `AC-AUTH-03` (failure — email delivery fails on registration)
- **Given** the account is created but Resend send fails,
- **When** registration completes,
- **Then** **the account is not rolled back**; user sees account-created-but-could-not-send; **resend verification** is available; error is logged safely (no secrets). No invented retry; **AR-6 PENDING**.
- **Source:** `USER-JOURNEY.md` 1.1; `ARCHITECTURE.md` §10.

#### `AC-AUTH-04` (validation — invalid registration input)
- **Given** a registration form,
- **When** `fullName` missing/empty, `email` missing/invalid, `password` missing, or unknown field present,
- **Then** **400 `VALIDATION_ERROR`** with field-level `details`; **nothing saved**. Password **strength policy NOT PINNED**; no invented minimum length/charset; no PII leak.
- **Source:** `USER-JOURNEY.md` 1.1; `ARCHITECTURE.md` §11; `AGENTS.md` §6.

#### `AC-AUTH-05` (authorization — no public admin registration; register creates passenger only)
- **Given** any unauthenticated caller,
- **When** they attempt to register with `role: 'admin'` / `role: 'operator'`, or call admin user-creation,
- **Then** `role` in body is **ignored/rejected**; created role is **`passenger`**; admin/operator creation requires approved admin flow (**U4 PENDING**; **A11 PENDING**); no public admin registration. Client-supplied role never trusted.
- **Source:** `requirements.md` §Roles; `ARCHITECTURE.md` §5/§6; `AGENTS.md` §7.

#### `AC-AUTH-06` (edge — email normalization; no enumeration)
- **Given** registration/login,
- **When** email has surrounding whitespace or mixed case,
- **Then** email is `trim` + `lowercase` before uniqueness + matching; login failure message is **same** for unknown email vs wrong password; register duplicate doesn't reveal verified state; resend-verification returns **generic** success regardless of account existence. (No account enumeration.) *(Role-string normalization beyond this NOT PINNED.)*
- **Source:** `ARCHITECTURE.md` §5/§11; `DATABASE.md` §3; `USER-JOURNEY.md` 1.3.

### Email verification

#### `AC-AUTH-07` (success — verify email)
- **Given** a valid, unused, unexpired verification token,
- **When** it is submitted (`POST /api/auth/verify-email { token }`; raw token hashed server-side; raw never stored),
- **Then** token consumed once, `users.emailVerifiedAt` set (server-set), user verified; user can log in + book. Conditional/idempotent.
- **Source:** `USER-JOURNEY.md` 1.2; `ARCHITECTURE.md` §5/§10; `design.md` §3.

#### `AC-AUTH-08` (failure — invalid token)
- **Given** a token that does not exist,
- **When** verification is attempted,
- **Then** rejected (**400 `VALIDATION_ERROR`**; no info leak); no change; user shown "Invalid verification link." *(Exact code pinned generic; token-error split NOT PINNED.)*
- **Source:** `USER-JOURNEY.md` 1.2; `API.md` §1.

#### `AC-AUTH-09` (failure — expired token)
- **Given** an expired verification token,
- **When** verification is attempted,
- **Then** rejected; no change; user shown "This link has expired" + **Resend verification**. Expiry value **AR-4 PENDING** (24h PROPOSED). Code re-checks expiry even though TTL index exists.
- **Source:** `USER-JOURNEY.md` 1.2; `ARCHITECTURE.md` §5/§12; `DATABASE.md` §5.

#### `AC-AUTH-10` (edge — already used / already verified; replay-safe)
- **Given** an already-consumed token or already-verified user,
- **When** verification is repeated,
- **Then** no-op; user shown "This email is already verified" + log in; `emailVerifiedAt` not re-set; no duplicate effect. (Setting `usedAt` + `emailVerifiedAt` conditional.) *(Repeated-call code `NOT PINNED`; booking still requires verified.)*
- **Source:** `USER-JOURNEY.md` 1.2; `ARCHITECTURE.md` §5.

#### `AC-AUTH-11` (success + failure — resend verification; rate-limited)
- **Given** an email address,
- **When** resend-verification is requested,
- **Then** **new** token issued; **invalidates nothing unless a new token is issued**; Resend re-sent; **rate-limited** (**429 `RATE_LIMITED`; AR-2 PENDING**; "Please wait before requesting another email"); **generic success** (no enumeration); **400** invalid email. Prior tokens not asserted revoked. *(Resend behavior `NOT PINNED` beyond this.)*
- **Source:** `USER-JOURNEY.md` 1.2; `ARCHITECTURE.md` §10; `design.md` §4.

#### `AC-AUTH-12` (authorization — verification mandatory before booking)
- **Given** a logged-in user with `emailVerifiedAt = null`,
- **When** they attempt any booking action (`POST /api/bookings`, payment retry, seat selection→booking),
- **Then** **403 `EMAIL_NOT_VERIFIED`**; **booking blocked**; no seats claimed; no payment started; user prompted to verify + resend. Verification requirement is **approved**; **whether an unverified user may log in is a DESIGN PROPOSAL (C-4), not approved**; mandatory-verification-before-booking is approved.
- **Source:** `requirements.md`; `ARCHITECTURE.md` §5; `USER-JOURNEY.md` 1.3/2.3; `AGENTS.md` §7.

### Login / session

#### `AC-AUTH-13` (success — login; session cookie; rotation; role redirect)
- **Given** valid credentials,
- **When** user logs in,
- **Then** server verifies password (constant-time; hashed), **creates a new session** (random 256-bit token; **SHA-256 hash stored**; not JWT; **rotate on every login**; any prior session handling not over-asserted), sets **`HttpOnly`, `Secure`, `SameSite=Lax` cookie** (cookie name **not pinned**; **AD-3 PENDING**), returns user incl. `role`; **frontend** routes by role (passenger→search/home; operator→operator dashboard; admin→admin dashboard); session lifetime **AR-4 PENDING** (7d PROPOSED); role read live per request. **No password logging.**
- **Source:** `USER-JOURNEY.md` 1.3; `ARCHITECTURE.md` §4/§5; `requirements.md` #6.

#### `AC-AUTH-14` (failure — invalid credentials; no enumeration; rate-limited)
- **Given** wrong email or wrong password,
- **When** login is attempted,
- **Then** **401 `UNAUTHENTICATED`** with **same generic "Invalid email or password"** (no field distinction; no enumeration); **no session**; **429 `RATE_LIMITED`** when throttled (**AR-2 PENDING**; "Too many attempts. Try again later."); **500 `INTERNAL_ERROR`** generic on server error; **400** malformed input.
- **Source:** `USER-JOURNEY.md` 1.3; `ARCHITECTURE.md` §11; `design.md` §4.

#### `AC-AUTH-15` (edge — unverified login proposal; booking still blocked)
- **Given** a user with `emailVerifiedAt = null`,
- **When** they log in,
- **Then** **booking remains blocked** (`403 EMAIL_NOT_VERIFIED`) regardless; whether a session may be issued for an unverified account is a **DESIGN PROPOSAL (C-4), not approved**; no change to mandatory-verification. 
- **Source:** `USER-JOURNEY.md` 1.3; `ARCHITECTURE.md` §5; `DATABASE.md` C-4.

#### `AC-AUTH-16` (success + failure — logout; no session restore)
- **Given** an authenticated session,
- **When** logout is called,
- **Then** **server-side session document deleted**, cookie cleared, **204/200**; user returns to public home; **back button does not restore protected page**; subsequent protected calls → **401 `UNAUTHENTICATED`**. **401** if no valid session. (No invented multi-session logout-all.)
- **Source:** `USER-JOURNEY.md` 1.5; `ARCHITECTURE.md` §5; `design.md` §4.

#### `AC-AUTH-17` (success + authorization — current user `/me`)
- **Given** a valid session,
- **When** `GET /api/auth/me`,
- **Then** **200** current user (`id`,`email`,`fullName`,`role`,`emailVerifiedAt`,`createdAt`,`updatedAt`); **`passwordHash` never returned**; no session token; no payment data. **401 `UNAUTHENTICATED`** without valid session.
- **Source:** `design.md` §4; `ARCHITECTURE.md` §5; `DATABASE.md` §3.

#### `AC-AUTH-18` (edge — session integrity; expiry; scope re-check)
- **Given** any protected request,
- **When** session is missing/invalid/expired, or role/scope changed since issue,
- **Then** **401 `UNAUTHENTICATED`** (missing/invalid/expired); **no trust in client-asserted identity/role**; `expiresAt` checked in code (TTL not sole guard); **role read live** (role change effective immediately); operator scope re-checked per request; after 401 user redirected to login then returned to intended page (journey). **Session token never stored raw / never returned.** 
- **Source:** `ARCHITECTURE.md` §5/§12; `USER-JOURNEY.md` §1.4; `AGENTS.md` §7.

### Password reset (pending)

#### `AC-AUTH-19` (PENDING A9 — not built unless approved)
- **Given** anyone,
- **When** `POST /api/auth/forgot-password` or `/reset-password` is called,
- **Then** **not in approved MVP; not built** until **A9** confirmed (`design.md` §4 "if A9 approved"; `ARCHITECTURE.md` §5 "not build"; no `password_reset_tokens` approved; `DATABASE.md`). *(If approved later: public; generic success; hashed single-use expiring reset token; set new hashed password; session invalidation NOT PINNED.)* **Not invented.**
- **Source:** `design.md` A9/§4; `ARCHITECTURE.md`; `USER-JOURNEY.md` A9.

---

## 2. Roles  (`AC-ROLE`)

**Scope.** Exactly **three roles**, **lowercase** `passenger`, `operator`, `admin`; **one role per user**; **server-side enforcement on every request**; no client-trusted role; role read live; no implicit escalation; operator **scope**; pending operator/admin provisioning. (`requirements.md` §Roles; `ARCHITECTURE.md` §5/§6.)

**Contradiction noted.** `USER-JOURNEY.md` uses `OPERATOR`/`ADMIN`/`Passenger`/`Operator`/`Admin` in prose but also lowercase; **`requirements.md` lowercase wins**. (`DATABASE.md` C-2; `API.md` API-C5; `ARCHITECTURE.md` C-3.) Role enums in `design.md`/`ARCHITECTURE.md` lowercase. No change made here; contradiction reported, not silently fixed.

**Pending.** **U4** operator creation vs promotion; **A11** first admin; **A7** one operator per train; **A12** operator manifest/passenger names; **removing last admin NOT PINNED** (`USER-JOURNEY.md` §4.2); **AD-* / AR-* **; no role-string normalization beyond lowercase + email lowercase.

### Role model & enforcement

#### `AC-ROLE-01` (success — exactly one of three roles; lowercase)
- **Given** any user,
- **When** their role is read,
- **Then** it is exactly one of `passenger` | `operator` | `admin` (lowercase); default `passenger` on self-register; one role per user; no other roles; no `role` array. 
- **Source:** `requirements.md` §Roles; `DATABASE.md` §3.

#### `AC-ROLE-02` (authorization — server-side check on every request; no UI trust)
- **Given** any request,
- **When** it targets a protected action,
- **Then** server checks authentication + **role** + **scope**; **hiding buttons/routes in UI is not access control**; no reliance on client-asserted role. Wrong role → **403 `FORBIDDEN`**; out-of-scope/unknown → **404**; unauthenticated → **401**.
- **Source:** `requirements.md`; `USER-JOURNEY.md` §1.4/§5; `ARCHITECTURE.md` §5.

#### `AC-ROLE-03` (authorization — cannot self-escalate; client role ignored)
- **Given** any user,
- **When** they submit `role`, `operatorId`, `userId`, `paymentStatus`, `status`, price fields, or attempt `PATCH /users/:id/role` on self/others without admin,
- **Then** client-supplied role/identity/status ignored or rejected; **no self-promotion**; role change requires **admin**; no arbitrary status writes; nothing saved. 
- **Source:** `AGENTS.md` §7; `ARCHITECTURE.md` §11; `design.md` §4.

#### `AC-ROLE-04` (edge — role change effective immediately; no token re-issue required)
- **Given** an admin changes a user's role,
- **When** that user makes the next request,
- **Then** **new role enforced immediately** (role read live from `users`, not cached in session); server re-checks scope; **no JWT stale-role**; session not required to be re-issued. (No invented effect timing; `ARCHITECTURE.md` §5.)
- **Source:** `ARCHITECTURE.md` §5; `USER-JOURNEY.md` §4.2.

#### `AC-ROLE-05` (PENDING U4/A11 — operator/admin provisioning not fully pinned)
- **Given** provisioning an operator/admin,
- **When** admin tries to create/promote,
- **Then** `passenger↔operator↔admin` role change is approved for **admin** (`PATCH /api/users/:id/role`); operator assignment separate (`POST /api/trains/:id/operator`, admin); **whether admin creates operator accounts or promotes registered users is U4 PENDING**; **no admin-create-user endpoint invented**; **first admin seed/env A11 PENDING**; **no public admin signup**; **removing last admin NOT PINNED** (must decide before building; not asserted blocked/allowed). 
- **Source:** `USER-JOURNEY.md` U4/§4.1/§4.2; `design.md` §4; `ARCHITECTURE.md` §6; `API.md` §3.

### Capability matrix (approved; pending noted)

#### `AC-ROLE-06` (success/authorization — Passenger capabilities)
- **Given** a `passenger`,
- **When** acting,
- **Then** can register/verify/login/logout; search; view seat map; select seats; create **own** booking (verified); pay; view **own** bookings/ticket; **cannot** access operator/admin pages/endpoints (**403**); **cannot** see others' bookings (**404**); **cannot** read/set fares; **cannot** manage trains/routes/departures/seats/users; **cannot** cancel/refund. (Booking always verified.)
- **Source:** `requirements.md` §Roles; `USER-JOURNEY.md` §0/§2; `ARCHITECTURE.md` §6.

#### `AC-ROLE-07` (success/authorization — Operator capabilities & scope)
- **Given** an `operator`,
- **When** acting,
- **Then** can login; view only **own assigned trains** (`train.operatorId == caller`); manage **own** trains' **departures** + **seat availability**; view own seat maps; **cannot** access other operators' trains/departures (**404**); **no fare access; cannot set fares** (see `AC-ROLE-09`); **cannot** manage users/roles/operator assignment; **cannot** change capacity (100); **cannot** cancel/refund; **cannot** book as passenger; no admin pages (**403**); no payment monitoring (`ARCHITECTURE.md` §6); operator **manifest** **PENDING A12**; operator train CRUD **PENDING U3**; operator assigned by admin **PENDING U4/A7**. 
- **Source:** `requirements.md` §Roles/finalized #8; `USER-JOURNEY.md` §3; `ARCHITECTURE.md` §6; `API.md` §11.
- *(Reconciliation.* `requirements.md` + `USER-JOURNEY.md` §3.4 deny operator fare access; `ARCHITECTURE.md` §6 doesn't forbid reading public departure `fare`; **`API.md` internally notes whether `fare` is exposed to operator on own departure is not pinned**; **binding approved reading applied; cannot set; contradiction reported; nothing invented.**)*

#### `AC-ROLE-08` (success/authorization — Admin capabilities)
- **Given** an `admin`,
- **When** acting,
- **Then** **full platform access**: manage **routes**, **trains**, **fares**, **departures**, **users/roles**, **operator assignments**; **monitor bookings + payments**; all server-validated; out-of-scope n/a; **cannot cancel bookings; cannot issue refunds in-app** (manual refund outside app); no invented admin-only scaffolding; exact admin monitoring paths/filters **U6/U7 NOT PINNED**; `MANUAL_REVIEW` resolution **U5 PENDING**; no `/admin/*` invented. 
- **Source:** `requirements.md` §Roles; `USER-JOURNEY.md` §4; `ARCHITECTURE.md` §6; `design.md` §4; `API.md` §12/§13.

#### `AC-ROLE-09` (authorization — operator has no fare access; cannot set fares; admin-only fare mutation; not-pinned read nuance)
- **Given** an operator,
- **When** they read or attempt to modify fares (`PUT /api/routes/:id/fare`, `fares` records, fare fields),
- **Then** **operator has no access to fares; cannot read fare records; cannot set fares; no fare management; 403; admin-only.** (`requirements.md` §Roles "no access to fares"; `USER-JOURNEY.md` §3.4; `ARCHITECTURE.md` §6.) 
- **Reconciliation / PENDING.** Public `GET /api/departures` returns `fare` to any caller as **public catalog data**, which is not operator fare access; `ARCHITECTURE.md` §6 doesn't forbid operator reading public departure fare, but `requirements.md` + `USER-JOURNEY.md` deny operator fare access and **`API.md` internally notes whether `fare` is exposed to operator on own departure is not pinned**; **operator cannot set fare** regardless; **binding approved reading applied; contradiction reported; nothing invented.**
- **Source:** `requirements.md`; `USER-JOURNEY.md`; `ARCHITECTURE.md`; `API.md` §4/§6/§11.

#### `AC-ROLE-10` (edge — out-of-scope operator → 404; wrong role → 403)
- **Given** an operator requesting another operator's train/departure/seat-action, or any operator requesting admin-only resource,
- **When** the request is made,
- **Then** out-of-scope resource → **404 `NOT_FOUND`** (resource hidden; no existence leak); admin-only → **403 `FORBIDDEN`**; not authenticated → **401**. 
- **Source:** `USER-JOURNEY.md` §1.4/§3.2/§3.4; `ARCHITECTURE.md` §5.

#### `AC-ROLE-11` (edge — ownership scope for passenger)
- **Given** a passenger requesting another user's booking or payment view,
- **When** the request is made,
- **Then** **404 `NOT_FOUND`** (not 403; no existence leak); `booking.userId == caller` or admin required; operator manifest scope separate. No cross-user reads. 
- **Source:** `USER-JOURNEY.md` §2.7; `ARCHITECTURE.md` §5; `design.md` §4.

---

## 3. Train Search  (`AC-SEARCH`)

**Scope.** Find trains by route + travel date; public read; only **future** departures; **fare + free-seat count**; not real-time; server rechecks at booking; empty results honest; no invented nearby dates; no fake data. Routes = `origin`/`destination`; **no `stations` collection**; schedule = `departures`. (`requirements.md` §In scope; `USER-JOURNEY.md` §2.1–2.2; `design.md` §3/§4; `ARCHITECTURE.md` §8; `DATABASE.md` §6/§7/§10.)

**Pending.** **U6** search matching/filter rules (exact vs partial names; case; routeId vs origin/destination; date required?; filtering); **A10** timezone + travel-date boundary + display; **A1** currency; **A5** seat numbering; **A4** recurring vs concrete; **U7**/**U6** list filtering; missing-fare behavior pinned, exact code **`FARE_NOT_SET` NOT PINNED**; **no nearby-date invention**. Cross-ref `API.md` §6/§7/§21; `DATABASE.md` §6/§10.

### Routes listing

#### `AC-SEARCH-01` (success — list routes)
- **Given** routes exist,
- **When** `GET /api/routes` (`?origin=&destination=`; matching **U6 PENDING**; `page`,`limit`,`limit≤100`),
- **Then** **public** list of **active** routes (`origin`,`destination`,`active`); inactive not listed for search; admin sees/manages all; no fare on route (`fares` separate); **no `stations`**; **200 `{data,meta}`**; empty → `data:[]`. 
- **Source:** `design.md` §4; `ARCHITECTURE.md` §7; `DATABASE.md` §6; `API.md` §5.

#### `AC-SEARCH-02` (authorization — public read; admin-only management)
- **Given** routes,
- **When** any caller reads, but a non-admin mutates,
- **Then** read is public; create/edit/delete route + fare = **admin**; operator cannot; no unauthenticated mutation. **Mutation rules + DELETE-with-dependents NOT PINNED**; no invented cascade. 
- **Source:** `design.md` §4; `ARCHITECTURE.md` §6; `requirements.md` §Roles.

### Departure search

#### `AC-SEARCH-03` (success — find trains by route + date; future only; fare + free seats)
- **Given** matching future departures on a route + date,
- **When** `GET /api/departures?routeId=&date=` (`page`,`limit`; matching **U6**; `routeId` baseline param; `date` semantics **A10**; route-first selection `USER-JOURNEY.md`; `origin`/`destination` search **U6**),
- **Then** **public** list of **future** departures only (`departureAt > now`, UTC; **only future listed; invalid past date rejected**; no nearby dates; no `CANCELLED`; no `departure.status`), each with **train**, **route**, `departureAt`, **fare** (`amountMinor`,`currency`; per route; admin-set; snapshot not relevant to listing), **free-seat count** + `totalSeats` (cap **100**), after **lazy expiry** runs first; **not real-time; server re-checks at booking**; **200 `{data,meta}`**; **empty → `data:[]` + no invented nearby dates.** 
- **Source:** `design.md` §3/§4; `USER-JOURNEY.md` §2.1; `ARCHITECTURE.md` §8; `requirements.md`.
- *(Exact response field names beyond pinned `fare`,`freeSeatCount`,`totalSeats`,`departureAt`,`train`,`route`,`id` `NOT PINNED`.)*

#### `AC-SEARCH-04` (failure — no results; invalid input; past date; server error)
- **Given** search,
- **When** no matching future departure / invalid input / past date / server error,
- **Then** no results → `data:[]` "No trains found for this route and date" + edit-search (no invented suggestions); missing/invalid → **400 `VALIDATION_ERROR`**, search not run; **invalid past date → rejected "Choose a future date"**; invalid ObjectId → 400; server error → **500 `INTERNAL_ERROR`** generic, **no partial/garbage results**, nothing invented. 
- **Source:** `USER-JOURNEY.md` §2.1; `ARCHITECTURE.md` §11; `design.md` §4.

#### `AC-SEARCH-05` (edge — fare not set; missing fare doesn't hide departure but blocks booking)
- **Given** a future departure whose route has no `fares` record,
- **When** search/detail is read,
- **Then** departure still listed; **"Fare not set"**; `freeSeatCount` still shown; **booking blocked; no invented price**; exact error code **`FARE_NOT_SET` NOT PINNED** (rule pinned). 
- **Source:** `USER-JOURNEY.md` §4.3; `design.md` §3; `ARCHITECTURE.md` §8; `DATABASE.md` §8.

#### `AC-SEARCH-06` (edge — lazy expiry before availability; no real-time)
- **Given** a pending hold past its 10-minute `expiresAt` on a departure,
- **When** free-seat count / seat map is read,
- **Then** **lazy expiry runs first** (conditional `PENDING_PAYMENT→EXPIRED`, seats released, idempotent, no cron) so free-seat count + map reflect released seats; **availability not real-time; not guaranteed; server re-checks atomically at booking**; `BLOCKED` + held + sold not counted free. 
- **Source:** `ARCHITECTURE.md` §8; `design.md` §3; `DATABASE.md` §17; `requirements.md` finalized #9.

#### `AC-SEARCH-07` (edge — departure passed / not found / inactive route)
- **Given** a passed or unknown departure, or inactive route,
- **When** accessed/searched,
- **Then** passed not shown in search; direct link → "This departure has passed" rejected; unknown → **404 `NOT_FOUND`**; inactive route not listed; no cancellation inference; no invented status. 
- **Source:** `USER-JOURNEY.md` §2.2; `design.md` §3; `ARCHITECTURE.md` §8.

#### `AC-SEARCH-08` (edge — matching + timezone not invented)
- **Given** search inputs,
- **When** matching occurs,
- **Then** exact vs partial station names, case normalization, route matching, **date required?**, filtering all **U6 PENDING**; **station master data NOT PINNED / no `stations` collection**; **store UTC; display + travel-date timezone A10 PENDING** (Asia/Dhaka PROPOSED); no server-local time. Nothing invented. 
- **Source:** `USER-JOURNEY.md` U6/§2.1; `DATABASE.md` §6/§7/C-1; `ARCHITECTURE.md` §7.

#### `AC-SEARCH-09` (authorization — search reads are public; personal data not exposed)
- **Given** any caller (even unauthenticated),
- **When** searching/detail,
- **Then** public reads allowed; **no passenger names** on public seat map; no booking data leaked; role checks still apply to operator-own + admin scoped variants; no `403` for public read. 
- **Source:** `ARCHITECTURE.md` §6; `API.md` §6; `USER-JOURNEY.md` §2.2.

#### `AC-SEARCH-10` (edge — pagination + no real-time seat maps; no waitlist)
- **Given** large result sets / full departures,
- **When** reading,
- **Then** `page`/`limit`, `limit≤100`, `meta`; **not real-time**; full → no available seat; **no waitlist**; no invented nearby-date; no seat-class filtering; no capacity field. 
- **Source:** `design.md` §4; `requirements.md`; `ARCHITECTURE.md` §15.

---

## 4. Train Management  (`AC-TRAIN`)

**Scope.** Manage **trains** (+ **routes** + **fares**; schedule = **departures**). **Admin full.** **Operator** manages only **own assigned trains** (pending exact CRUD) and **cannot** read/set fares, manage users, or change capacity. Unique train `code`; `name`; nullable `operatorId` (**A7 PENDING**); **no capacity**; **no seat-class**; **no fare on train**; **no train status/cancellation** (**A13 PENDING**, not built); routes `(origin,destination,active)`, unique; one fare per route admin-set; integer minor + `currency` (**A1 PENDING**); fare applies to **new** bookings only; missing fare → blocked. (`requirements.md`; `design.md` §4; `ARCHITECTURE.md` §7/§8; `DATABASE.md`.)

**Schedule management (departures)** is part of train management; schedule rules in `AC-TRAIN-10`/`AC-TRAIN-11`, hold rules §6, + `USER-JOURNEY.md` §3.3/§4.4: operator own trains (**U3 PENDING**), admin all; create/edit departure `{trainId,routeId,departureAt(UTC,future),route...}`; exactly **100** embedded seats created; unique `(trainId,departureAt)`; **editing/deletion of booked departure PENDING U2/AR-8** (see `AC-TRAIN-11` + `ARCHITECTURE.md` §8 safe proposal); no capacity edit; no fare; no `status`. **No `schedules` collection** (schedule = `departure`); **recurring PENDING A4** (concrete PROPOSED).

**Pending.** **U3** operator CRUD; **U2/AR-8** edit/delete booked; **U4** operator provisioning; **A7**; **A4**; **A8** (seat blocking §5); **A13**; **A1**; **A10**; train/route **DELETE-with-dependents NOT PINNED**; no invented cascade; no departure `status`. Cross-ref `API.md` §4/§5/§6/§21; `DATABASE.md` §6/§9/§10.

### Trains

#### `AC-TRAIN-01` (success — create train; admin; unique code)
- **Given** admin,
- **When** `POST /api/trains { code, name, operatorId? }` (code `trim`,non-empty,**unique**; `operatorId` ObjectId|null → `role=operator`, **A7 PENDING**; no `capacity`,`fare`,`status`,`seatClass`; unknown fields rejected),
- **Then** **201** created; `code` duplicate → **409 `DUPLICATE_REQUEST`** (unique→409; name **not pinned**); **400** invalid; **403** non-admin; **operator create rights U3 PENDING** (baseline operator read-own + admin full). 
- **Source:** `design.md` §4; `USER-JOURNEY.md` §4.3; `DATABASE.md` §9.

#### `AC-TRAIN-02` (success — read; scope)
- **Given** trains,
- **When** `GET /api/trains`, `GET /api/trains/:id`,
- **Then** **operator** sees only own (`operatorId==caller`, out-of-scope→404); **admin** all; baseline operator read-own + admin full; **public bare listing NOT PINNED**; passenger reads trains via `GET /api/departures`; `passwordHash`/fares not leaked. 
- **Source:** `design.md` §4; `ARCHITECTURE.md` §6; `API.md` §4.

#### `AC-TRAIN-03` (success + PENDING — edit train; operator scope; delete not pinned)
- **Given** a train,
- **When** `PATCH /api/trains/:id` (`name`/`code`/`operatorId` subset; no `capacity`,`fare`,`status`,`seatClass`),
- **Then** admin allowed; operator-own **U3 PENDING**; unique `code` rechecked; invalid→400; **DELETE `/api/trains/:id` baseline; no rule for train with departures/bookings; not invented; U3 PENDING**; **no cancellation; no cascade invented**; out-of-scope→404. 
- **Source:** `design.md` §4; `USER-JOURNEY.md` U3; `API.md` §4.

#### `AC-TRAIN-04` (success + authorization — assign operator; admin)
- **Given** a train + operator user,
- **When** `POST /api/trains/:id/operator { operatorId: ObjectId|null }`,
- **Then** **admin** assigns (or clears with `null`); `operatorId` references `role=operator`; invalid→400; not found→404; **A7 one-operator PENDING; U4 PENDING**; operator scope root updated; no operator self-assign; no capacity/fare change. 
- **Source:** `design.md` §4; `requirements.md` finalized #8; `ARCHITECTURE.md` §5/§6.

#### `AC-TRAIN-05` (validation — no invented train fields; capacity fixed; no seat class)
- **Given** train create/edit,
- **When** client sends `capacity`, `seats`, `seatClass`, `fare`, `status`, `operatorId` (non-admin/unvalidated), unknown fields,
- **Then** ignored/rejected; **no capacity change** (100 fixed); **no seat class**; **no fare on train**; **no train status**; nothing saved. 
- **Source:** `requirements.md`; `DATABASE.md` §9; `AGENTS.md` §7.

### Routes (`routes`, **not** `stations`)

#### `AC-TRAIN-06` (success + validation + authorization — manage routes; no stations; unique)
- **Given** admin,
- **When** `POST /api/routes`, `PATCH /api/routes/:id`, `DELETE /api/routes/:id`, `GET /api/routes`, `GET /api/routes/:id` (`{origin,destination,active}`; trim; non-empty; `active` bool default true; unique `(origin,destination)`; matching **U6**),
- **Then** route created/edited; **duplicate route rejected 409 `DUPLICATE_REQUEST`** ("This route already exists"); invalid→400; admin-only mutation; public read active; **no `stations` collection; no station endpoints; no station master data; no fare on route; no invented cascade**; **DELETE-with-dependents NOT PINNED**; **U6 matching PENDING**; **module-name contradiction `API-C6` reported** (`USER-JOURNEY.md` calls it "Route and Station Management"; approved model has no stations). 
- **Source:** `ARCHITECTURE.md` §7; `DATABASE.md` §6/§7/C-1; `design.md` §4; `API.md` API-C6.

### Fares (one per route; admin-only; integer minor + currency; snapshot)

#### `AC-TRAIN-07` (success — set one fare per route; admin only; applies to new bookings only)
- **Given** admin + route,
- **When** `PUT /api/routes/:id/fare { amountMinor, currency }`,
- **Then** create/update **one `fares` per route** (unique `routeId`); `amountMinor` **integer ≥1, no floats; zero/negative rejected**; `currency` explicit (**A1 PENDING**, value not hardcoded); **applies to NEW bookings only; existing bookings keep `fareSnapshot`; no fare history; no fare editing by operator; no invented price**; **server-computed total = fare × seatCount**; **200**; invalid→400; **403** non-admin; **404** route not found. 
- **Source:** `requirements.md` finalized #1; `USER-JOURNEY.md` §4.3; `design.md` §4; `DATABASE.md` §8; `ARCHITECTURE.md` §8.

#### `AC-TRAIN-08` (failure — missing fare; booking blocked; no invented price)
- **Given** a route with no `fares` record,
- **When** departure shown or booking attempted,
- **Then** **"Fare not set"**; **booking blocked; no invented price; no zero-default fare**; `freeSeatCount` still shown; exact error code **`FARE_NOT_SET` NOT PINNED**. 
- **Source:** `USER-JOURNEY.md` §4.3; `ARCHITECTURE.md` §8; `requirements.md` Booking rules.

#### `AC-TRAIN-09` (authorization — operator has no fare access; cannot set fares; admin-only)
- **Given** operator,
- **When** reading fare records / setting fares,
- **Then** **no access to fares; cannot set fares; 403**; admin-only. *(Public `GET /api/departures` `fare` display is public catalog data, not operator fare access; exact operator `fare` exposure not pinned; cannot set; see `AC-ROLE-09`; `API.md` internal "not pinned" note reconciled to binding requirements; reported.)*
- **Source:** `requirements.md` §Roles; `USER-JOURNEY.md` §3.4; `ARCHITECTURE.md` §6.

### Schedules / departures (schedule management; summary — see §6/§7)

#### `AC-TRAIN-10` (success + validation + authorization — create/edit departure; scope; concrete dated; pending U2/U3/A4)
- **Given** operator (own train) or admin,
- **When** `POST /api/departures {trainId,routeId,departureAt(UTC ISO-8601; valid; future? not fully pinned; A10)}`, `PATCH /api/departures/:id`,
- **Then** **concrete dated departure** (no recurrence; **A4 PENDING**; concrete PROPOSED); server creates **exactly 100** embedded seats (`number`,`AVAILABLE`,`bookingId=null`); **unique `(trainId,departureAt)`** → **409 `DUPLICATE_REQUEST`** "A departure already exists at this time"; invalid schedule→400; references valid; nothing saved; **operator own train only (U3 PENDING; baseline own + admin); out-of-scope→404**; **no `capacity`,`status`,`seats`,`fare` client-set**; **editing booked departure: refuse `departureAt`/`routeId` change once any booking exists (AR-8 safe proposal; U2 PENDING); no silent change; no cancellation**; no fare edit; **no `schedules` collection**; **no recurring endpoints.** 
- **Source:** `USER-JOURNEY.md` §3.3/§4.4; `design.md` §4; `ARCHITECTURE.md` §8; `DATABASE.md` §10; `API.md` §5 API-C1.

#### `AC-TRAIN-11` (PENDING U2/AR-8 — editing/deleting booked departure not finalized; no cancellation)
- **Given** a departure with any booking,
- **When** edit or delete is attempted,
- **Then** **no silent change; no booked-departure deletion; no cancellation**; `departureAt`/`routeId` edit refused once any booking exists (`ARCHITECTURE.md` §8 current instruction pending **U2**); exact editable-fields + whether unbooked delete allowed **U2 PENDING**; **contradiction `API-C1`** (`design.md` baseline `PATCH`/`DELETE` vs `ARCHITECTURE.md` no-deletion + no-edit-after-booking) **reported, not silently resolved**; **`CANCELLED` departure not added** (**A13 PENDING**, not built). 
- **Source:** `USER-JOURNEY.md` U2/§3.3; `ARCHITECTURE.md` §8/AR-8; `design.md` §4; `API.md` §5.

#### `AC-TRAIN-12` (authorization — passenger cannot mutate schedules)
- **Given** a passenger,
- **When** attempting train/route/fare/departure/seat-block mutations,
- **Then** **403 `FORBIDDEN`**; no changes; public read only. 
- **Source:** `requirements.md` §Roles; `ARCHITECTURE.md` §6.

---

## 5. Seat Selection  (`AC-SEATSEL`)

**Scope.** Specific seat numbers; view seat map; select one or more available seats; **no seat classes**; **seat sold at most once per departure; DB-enforced**; **max 100 seats**; **no per-person cap**; total from server fare; **server re-checks atomically at booking**; no real-time; no waitlist. Blocked vs sold not selectable. Seat structure embedded in `departure`; **no `seats` collection**. (`requirements.md` §Constraints/finalized #3; `USER-JOURNEY.md` §2.2–2.4; `ARCHITECTURE.md` §8; `DATABASE.md` §11.)

**Seat shape.** `departures.seats[]`, **exactly 100**, `_id:false`; `number` (unique; range **A5 PENDING**, **1–100 PROPOSED**; **cap-100 binding**); `status` `AVAILABLE|BLOCKED`; `bookingId` null→held/sold. **Free = `AVAILABLE` AND `bookingId == null`** after lazy expiry. **Sold is derived from `bookingId != null`; no third storage status.** (Display may show available/sold/blocked; `USER-JOURNEY.md` 2.2.)

**Pending.** **A5** seat-numbering format; **A6** per-seat passenger fields (one `passengerName` **PROPOSED**; **no age/gender/ID added**); **A8** block/unblock-unsold semantic (`BLOCKED` storage + atomic `bookingId=null` filter baseline; **not fully pinned**); **A1** currency; **A10**; no real-time; **seat range/scheme not approved beyond cap-100 + unique**. Cross-ref `API.md` §7/§8; `DATABASE.md` §11/§15/§18.

### Seat map

#### `AC-SEATSEL-01` (success — view seat map)
- **Given** a departure,
- **When** `GET /api/departures/:id`,
- **Then** show train name/code, route, `departureAt`, fare, seat map `[{ number, status, sold?... }]`; **lazy expiry first**; available/sold/blocked display; **sold + blocked not selectable**; **no passenger names** on public map; **not real-time; server re-checks at booking**; cap **100**; invalid id→400; unknown→404; passed→rejected. 
- **Source:** `USER-JOURNEY.md` §2.2; `ARCHITECTURE.md` §8; `design.md` §4; `API.md` §7.

#### `AC-SEATSEL-02` (success + edge — all sold/blocked; no waitlist; capacity)
- **Given** every seat sold or blocked (or departure full),
- **When** map read / seat selection attempted,
- **Then** "No seats available for this departure"; continue disabled; **no waitlist**; **no oversell**; **no capacity change**; no invented nearby seat. 
- **Source:** `USER-JOURNEY.md` §2.2/§2.3; `requirements.md`; `ARCHITECTURE.md` §8.

### Select seats

#### `AC-SEATSEL-03` (success — select one or more specific available seats; no per-person cap; no seat class)
- **Given** available seats,
- **When** passenger selects one or more,
- **Then** seats highlighted; **running total from server-provided fare** (`totalMinor = fare × seatCount`, integer minor + `currency`, **A1**; no client price editing); **Continue**; specific seat numbers required; **no per-person/per-booking cap** (only availability); **no seat class**; **not logged in → login then return**; **unverified → verify + resend; booking blocked `EMAIL_NOT_VERIFIED`**; seat availability not re-asserted client-side as control. 
- **Source:** `USER-JOURNEY.md` §2.3; `requirements.md`; `AGENTS.md` §7.

#### `AC-SEATSEL-04` (validation — no seat selected; invalid/duplicate/out-of-range seat number)
- **Given** seat selection,
- **When** no seat selected, or `seatNumber` invalid (non-integer, duplicate in array, not an existing seat, not available; range per **A5**),
- **Then** "Select at least one seat" / continue disabled client-side; server **400 `VALIDATION_ERROR`** on malformed + duplicate + non-existent; **nothing claimed**; no booking created. 
- **Source:** `USER-JOURNEY.md` §2.3; `ARCHITECTURE.md` §8; `API.md` §8.

#### `AC-SEATSEL-05` (failure + edge — seat taken; stale map; conflict; refresh)
- **Given** a seat available in UI but taken/blocked by the time of action,
- **When** selection→booking attempted, or seat taken while filling passenger info,
- **Then** **server re-checks atomically at booking**; selection capped client-side but **server would reject anyway**; **`409 SEAT_UNAVAILABLE`**; stale map can't oversell; user shown "Seat N is no longer available" / "Those seats were just taken." + **refreshed seat map**; **no booking created; no charge**; `MORE seats than available` capped + server rejects. 
- **Source:** `USER-JOURNEY.md` §2.4/§2.5; `ARCHITECTURE.md` §8; `design.md`; `AGENTS.md` §7.

#### `AC-SEATSEL-06` (edge — concurrency: seat sold at most once per departure; DB-enforced; no read-then-write)
- **Given** concurrent attempts for the same seat(s) on the same departure,
- **When** booking claims run,
- **Then** **one atomic single-document update** on `departure`; no requested seat already blocked/held; **exactly one winner; loser `409 SEAT_UNAVAILABLE`; no partial claim; no oversell; no duplicate seat**; **no read-then-write reliance; no in-memory lock; no app-only check**; seat structure fixed (100 unique `number`s; no add/remove; no duplicate seat docs; no separate `seats` collection). **Concurrency tests required.** 
- **Source:** `requirements.md` finalized #3; `AGENTS.md` §7/§8; `ARCHITECTURE.md` §8/AD-5; `DATABASE.md` §18.

### Per-seat passenger info (**A6 PENDING**)

#### `AC-SEATSEL-07` (PENDING A6 — per-seat passenger fields; proposed minimum; no invented extras)
- **Given** selected seats,
- **When** passenger info is entered,
- **Then** **per-seat passenger info required; PENDING A6**; **proposed minimum one `passengerName` per seat, no age, gender, or ID number — NOT approved**; missing name → "Enter a name for seat N" + cannot continue; name too long/invalid→field error; **no extra passenger fields added**; `passengerName` required non-empty after trim; **max length NOT PINNED**; **`users.fullName` (account) is separate from per-seat `passengerName`.** 
- **Source:** `USER-JOURNEY.md` §2.4; `design.md` A6; `DATABASE.md` §12; `requirements.md`.

#### `AC-SEATSEL-08` (edge — review + no persistence before pay; no price editing)
- **Given** seats + names filled,
- **When** review screen shown,
- **Then** show departure, seats, names, total (`fare×seatCount`, `currency`, **A1**); **nothing persisted until booking**; no price editing; **server recomputes at booking**; proceed to payment. *(What's persisted exactly `NOT PINNED` beyond approved.)*
- **Source:** `USER-JOURNEY.md` §2.4; `design.md` §3; `AGENTS.md` §7.

### Blocked seats (operator/admin; **A8 PENDING**; cross-ref §11)

#### `AC-SEATSEL-09` (success/failure + PENDING A8 — block/unblock unsold seats; sold cannot be blocked; atomic)
- **Given** an operator (own departure, scope-checked) or admin,
- **When** block/unblock an unsold seat (`POST /api/departures/:id/seats/:seatNumber/block|unblock`; baseline `design.md` §4; **A8 semantic PENDING**),
- **Then** **block atomic `→BLOCKED` only where `bookingId == null`; unblock `→AVAILABLE` only where `bookingId == null`**; **sold/held seat cannot be blocked or changed**; seat sold concurrently → rejection after atomic re-check; blocked excluded from claims; **capacity stays 100**; out-of-scope→404; no cancellation; no seat-class; **blocked unsold counts against 100 but not sellable**; **`A8` confirmation + U3 pending**; *(whether a held seat can be blocked: cannot per filter; exact CRUD `NOT PINNED`.)*
- **Source:** `ARCHITECTURE.md` §8; `design.md` §4; `USER-JOURNEY.md` §3.4; `DATABASE.md` §11; `design.md` A8.

---

## 6. 10-minute Seat Hold  (`AC-HOLD`)

**Scope.** **Approved (A2 resolved; `requirements.md` finalized #9).** Seats **reserved atomically when a booking is created**; held **10 minutes**; `bookings.expiresAt = createdAt + 10 minutes` (UTC; server-set); active while `status=PENDING_PAYMENT` **and** `expiresAt > now` **and** seats still held; **expired holds released lazily; no cron; no background worker; no TTL on `bookings`/seats; no hold extension; no renewal** (not extended by payment retry); **no per-seat timer; no `seat_holds` collection.** (`AGENTS.md` §7; `ARCHITECTURE.md` §8 + AD-5/AD-13; `design.md` §3; `DATABASE.md` §16–18; `requirements.md`.)

**10 minutes** is an **approved constant**, read from approved config, not re-derived; not a per-record field. Hold applies only to `PENDING_PAYMENT`. 

### Atomic claim at booking creation

#### `AC-HOLD-01` (success — atomic multi-seat claim at creation; no read-then-write; no partial)
- **Given** a valid booking request + available seats + active hold not yet created,
- **When** booking is created,
- **Then** **one `findOneAndUpdate`** on `departure`; filter asserts **no requested seat** `number∈requested` has `status != AVAILABLE` or `bookingId != null`; update sets `bookingId = booking._id` on matching seats (`arrayFilters`); **all-or-nothing; no partial claim**; **claim re-checks availability at write time, not from prior read**; `PENDING_PAYMENT` booking created first (so `_id` exists) then claimed; `expiresAt=now+10min`; fare snapshot + total server-set. 
- **Source:** `ARCHITECTURE.md` §8; `design.md` §3; `DATABASE.md` §16; `AGENTS.md` §7.

#### `AC-HOLD-02` (failure — claim fails; no partial; no charge; pending booking removed)
- **Given** any requested seat not claimable at write time,
- **When** atomic claim runs,
- **Then** no document matches → **at least one seat taken → `409 SEAT_UNAVAILABLE`**; **nothing partially claimed; no seat left held by failed attempt; just-created pending booking removed**; no payment started; no charge; refreshed map. **Loser of a race `409`.** 
- **Source:** `ARCHITECTURE.md` §8; `design.md` §3; `DATABASE.md` §16/§18.

#### `AC-HOLD-03` (edge — process death between steps; no transaction required; safe ordering; compensation)
- **Given** process dies mid-flow,
- **When** after insert before claim / after claim before payment,
- **Then** **no multi-document transaction required**; ordering + conditional filters + compensation + lazy expiry keep it safe: booking with no seats **expires harmlessly**; claimed-but-unpaid seats **released at `expiresAt`**; release idempotent; no oversell. (Transactions supported on Atlas replica sets but **not required**; `AGENTS.md` §7; `ARCHITECTURE.md` AD-5/§9; `DATABASE.md` §19.) 
- **Source:** `ARCHITECTURE.md` §8/§9; `DATABASE.md` §16/§19.

### Hold window + lazy expiry

#### `AC-HOLD-04` (success — hold active window; no extension; expiry boundary)
- **Given** a `PENDING_PAYMENT` booking,
- **When** time passes,
- **Then** hold active while `expiresAt > now` (server UTC); **10 minutes**; **`expiresAt` not extended** (not by payment retry); no renewal; no hold beyond; confirm requires hold active **at confirm time**; no client clock trust. 
- **Source:** `requirements.md` finalized #9; `ARCHITECTURE.md` §8; `DATABASE.md` §16; `design.md` §4.

#### `AC-HOLD-05` (failure — expired hold → `EXPIRED`; seats released lazily; `BOOKING_EXPIRED`)
- **Given** `PENDING_PAYMENT` past `expiresAt`,
- **When** lazy expiry runs (before availability read / claim / payment confirm / `GET /api/bookings/:id` / payment retry; on payment callback; `GET /api/departures`; no cron),
- **Then** **conditional `findOneAndUpdate { _id, status: PENDING_PAYMENT, expiresAt <= now } → EXPIRED`** (can't race `CONFIRMED`); **seats released** (clear `bookingId→null` where `seats.bookingId == booking._id`, not touching `status`; sold seats not released; idempotent); booking → **`EXPIRED`**; user "Your booking expired. Please select seats again."; payment retry → **409 `BOOKING_EXPIRED`**; no auto-confirm; no invented cron. 
- **Source:** `ARCHITECTURE.md` §8; `design.md` §3; `USER-JOURNEY.md` §2.5; `DATABASE.md` §12/§17; `design.md` §4.

#### `AC-HOLD-06` (edge — release idempotent; no cron; no TTL for holds; nothing auto-deleted; no double release)
- **Given** repeated lazy-expiry runs / already-released seats,
- **When** release re-runs,
- **Then** **idempotent** (clearing already-`null` harmless; conditional `status:PENDING_PAYMENT`); **no cron; no background; no TTL on `bookings`/seats; no document auto-deleted; no `seat_holds`**; **TTL only `sessions.expiresAt` + `email_verification_tokens.expiresAt`** (auth housekeeping; code re-checks; ~1min approx; **AR-4**). **`MANUAL_REVIEW` does not re-claim/re-assign seats.** 
- **Source:** `ARCHITECTURE.md` §8/§12; `DATABASE.md` §17/§23; `AGENTS.md` §7; `requirements.md` finalized #9.

#### `AC-HOLD-07` (edge — expiry cannot race confirmation; payment PAID first; safe outcome)
- **Given** expiry racing a payment confirmation,
- **When** both run,
- **Then** conditional `PENDING_PAYMENT` filters; **payment marked `PAID` first; then conditional `PENDING_PAYMENT→CONFIRMED`**; **expiry can't race confirm; no auto-confirm on expiry**; if confirm loses (expired/seats not held) → **`MANUAL_REVIEW` safe outcome**, never auto-confirm, never auto-refund; no read-then-write. 
- **Source:** `ARCHITECTURE.md` §8/§9; `DATABASE.md` §12/§17/§21; `design.md` §3.

### Hold ownership + scope

#### `AC-HOLD-08` (edge — hold belongs to booking; server-set; no client hold control; no invented rules)
- **Given** a held seat,
- **When** inspected,
- **Then** `bookingId` back-ref to owning booking; hold expiry = `bookings.expiresAt` (not duplicated on seat); **no per-seat passenger; no per-seat price on departure; no per-seat timer; no third seat status; no `seat_holds`**; **client cannot extend/release/force hold; no hold-extension rule approved**; no `MANUAL_REVIEW` trigger from hold length alone (only payment-after-expiry + seat-unavailable). 
- **Source:** `ARCHITECTURE.md` §8; `DATABASE.md` §11/§16; `AGENTS.md` §7.

#### `AC-HOLD-09` (PENDING — `PAYMENT_FAILED` vs `EXPIRED` ordering + `MANUAL_REVIEW` ordering not pinned)
- **Given** a verified payment failure arriving **after** expiry, or `MANUAL_REVIEW` vs verified-failure race,
- **When** processed,
- **Then** seats are released in both `EXPIRED` and `PAYMENT_FAILED`; conditional updates keep state consistent; **exact `PAYMENT_FAILED`-vs-`EXPIRED` ordering NOT PINNED**; **`MANUAL_REVIEW`-vs-failure ordering NOT PINNED**; **approved invariants hold**: never auto-confirm, never auto-refund, `MANUAL_REVIEW` safe outcome for valid-payment + expired/not-held; **no invented precedence.** 
- **Source:** `DATABASE.md` C-6/§25; `ARCHITECTURE.md` §9; `API.md` §19/§21; `design.md`.

---

## 7. Booking  (`AC-BOOKING`)

**Scope.** Only **`passenger`** + **verified email**; one booking : one **scheduled departure** : **≥1 specific seat**; no per-person cap; no seat class; no multi-leg; server-computed integer-minor total; **fare per route admin-set; `totalMinor = fare × seatCount`; fare snapshotted; client amounts/status ignored; no fare → blocked**; **10-min atomic hold**; **confirmed only after server-verified SSLCommerz payment AND hold still active AND seats still held**; explicit status machine; **no cancellation; no refunds.** Booking reference format **U1/AR-7 PENDING**; `id` = ObjectId; no invented PNR. (`requirements.md` Booking rules; `ARCHITECTURE.md` §8; `design.md` §3/§4; `DATABASE.md` §12; `USER-JOURNEY.md` §2.5–2.7.)

**Booking status.** `PENDING_PAYMENT | CONFIRMED | EXPIRED | PAYMENT_FAILED | MANUAL_REVIEW`. **No `CANCELLED`, `REFUNDED`, `WAITLISTED`.** Transitions explicit + conditional only. See `AC-HOLD-*` for hold mechanics; `AC-PAY-*` for payment interaction. `MANUAL_REVIEW` details §7 `AC-BOOKING-11` + §8 `AC-PAY-05`/`AC-PAY-06`.

### Create booking

#### `AC-BOOKING-01` (success — create pending booking + atomic claim + initiate payment; server authority)
- **Given** verified `passenger`, future bookable departure, route fare set, ≥1 available seat, valid per-seat info,
- **When** `POST /api/bookings { departureId, seats: [ { seatNumber, passengerName } ] }` (baseline; `passengerName` per seat **A6 PENDING**; `seatNumber` **A5 PENDING**; unknown/price/status/identity fields rejected),
- **Then** **lazy expiry first**; load departure + route + fare; **no fare → blocked**; **future + bookable** check; **recompute `totalMinor = fare × seatCount`**; insert **`PENDING_PAYMENT`** booking `expiresAt=now+10min`, **fare snapshot** (`amountMinorPerSeat`,`currency`,`totalMinor`,`currency`; immutable seat lines `seatNumber`,`passengerName`,`priceMinor=fare`); **atomic claim**; claim fail→delete pending→**409 `SEAT_UNAVAILABLE`**; create `payments` **`INITIATED`** (unique `tran_id`/`providerTxnId`, server amount); initiate SSLCommerz; **return pending booking + payment redirect URL** (`paymentRedirectUrl` name **not pinned**); **`userId` from session; `role=passenger`**; **`201`**. 
- **Source:** `requirements.md`; `design.md` §3/§4; `ARCHITECTURE.md` §8; `DATABASE.md` §12/§16; `API.md` §9.

#### `AC-BOOKING-02` (authorization — verified passenger only; no client trust; ownership)
- **Given** any caller,
- **When** creating/accessing booking,
- **Then** **`requireAuth` + `requireVerifiedEmail` + `passenger`**; unverified→**403 `EMAIL_NOT_VERIFIED`**; non-passenger→**403 `FORBIDDEN`**; unauthenticated→**401 `UNAUTHENTICATED`**; **only `passenger` creates bookings; operator/admin cannot**; `userId` from session; **never trust client `price`,`total`,`fare`,`amount`,`amountMinor`,`totalMinor`,`currency`,`status`,`paymentStatus`,`seat status`,`bookingId`,`userId`,`role`,`expiresAt`,`providerTxnId`**; unknown fields rejected; no arbitrary status writes. 
- **Source:** `requirements.md`; `AGENTS.md` §7; `ARCHITECTURE.md` §5/§11; `design.md` §4.

#### `AC-BOOKING-03` (validation — seat + departure + passenger validation; nothing saved on invalid)
- **Given** booking request,
- **When** invalid `departureId` (malformed ObjectId→400; unknown→404; passed→reject; inactive route→reject; no fare→block), `seats` empty, `seatNumber` invalid/duplicate/non-existent/not available, `passengerName` missing/blank/too long, unknown field,
- **Then** **400 `VALIDATION_ERROR`** field-level; **nothing claimed/saved**; no partial; no invented rules; **seatNumber unique in array; count ≥1; no max pinned; no per-person cap; no seat class; `seatNumber` matches `departure.seats[].number`.** 
- **Source:** `ARCHITECTURE.md` §8/§11; `design.md` §4; `DATABASE.md` §12; `USER-JOURNEY.md` §2.4.

#### `AC-BOOKING-04` (failure — seat unavailable; no partial; no charge; `SEAT_UNAVAILABLE`)
- **Given** any requested seat not claimable,
- **When** atomic claim fails,
- **Then** **409 `SEAT_UNAVAILABLE`**; nothing partially claimed; pending booking removed; no payment; no charge; refreshed map. (Concurrency detail `AC-HOLD-02`/`AC-SEATSEL-06`.)
- **Source:** `design.md` §4; `ARCHITECTURE.md` §8; `AGENTS.md` §7.

#### `AC-BOOKING-05` (failure — fare not set; no invented price)
- **Given** route has no `fares` record,
- **When** booking attempted,
- **Then** **booking blocked; no invented price; no zero default; no claim; no payment**; "Fare not set"; exact code **`FARE_NOT_SET` NOT PINNED**. 
- **Source:** `requirements.md` Booking rules; `USER-JOURNEY.md` §4.3; `ARCHITECTURE.md` §8.

### Booking status lifecycle

#### `AC-BOOKING-06` (success + edge — full state machine; explicit conditional transitions; no arbitrary writes)
- **Given** a booking,
- **When** events occur,
- **Then** transitions only:
  - create → **`PENDING_PAYMENT`** (`expiresAt=now+10min`; hold active);
  - `PENDING_PAYMENT → CONFIRMED` (server-verified payment **AND** hold active `expiresAt>now` **AND** all seats still `bookingId==this` **AND** payment `PAID` first; conditional; repeated no-op; no auto-confirm on expiry);
  - `PENDING_PAYMENT → EXPIRED` (`expiresAt<=now`; lazy; conditional; seats released; can't race `CONFIRMED`);
  - `PENDING_PAYMENT → PAYMENT_FAILED` (verified payment failure; seats released; no confirm; **ordering vs `EXPIRED` NOT PINNED**; unverified failure no-op);
  - `PENDING_PAYMENT → MANUAL_REVIEW` (verified payment but hold expired / seats no longer held);
  - `EXPIRED → MANUAL_REVIEW` (late verified payment; seats not held; payment `PAID`);
  - **no other transitions; no arbitrary status writes; `CONFIRMED`,`PAYMENT_FAILED`,`MANUAL_REVIEW` terminal; `EXPIRED` only `→MANUAL_REVIEW`; no transitions out of `MANUAL_REVIEW` pinned; no `CANCELLED`/`REFUNDED`.**
- **Source:** `design.md` §3; `ARCHITECTURE.md` §8/§9; `DATABASE.md` §12; `API.md` §14; `AGENTS.md` §7.

#### `AC-BOOKING-07` (success — `CONFIRMED` semantics; seats kept; no cancellation)
- **Given** verified payment + hold active + seats held,
- **When** `→CONFIRMED`,
- **Then** seat `bookingId` **retained** (not released); immutable `bookings.seats[]` snapshot + `fareSnapshot` + `totalMinor` + `currency` unchanged; confirmation email after DB commit (`confirmationEmailSentAt`, `AC-EMAIL-*`); `expiresAt` no longer relevant; **no cancellation; no refund; no seat reassignment; no editing booking.** 
- **Source:** `ARCHITECTURE.md` §8/§9/§10; `DATABASE.md` §12; `requirements.md`.

#### `AC-BOOKING-08` (success/failure — `PAYMENT_FAILED` semantics; seats released; no auto-refund; retry)
- **Given** verified payment failure,
- **When** `→PAYMENT_FAILED`,
- **Then** seats **released**; immutable booking snapshot kept; no confirmation email; **no automatic refund; no `CANCELLED`**; user "Payment failed. Your seats were not booked." + retry option; **payment retry (`POST /api/bookings/:id/payments`) applies only to `PENDING_PAYMENT` unexpired + seats held; NOT `PAYMENT_FAILED`**; any re-attempt **re-checks availability + re-claims + creates new booking/payment**; no invented auto-retry; **contradiction `API-C2` (booking vs payment `PAYMENT_FAILED`; mapping pending) reported.** 
- **Source:** `USER-JOURNEY.md` §2.5; `ARCHITECTURE.md` §9; `design.md` §3; `DATABASE.md` C-5; `API.md` §9/§15; `API-C2`.

#### `AC-BOOKING-09` (success + edge — `EXPIRED` semantics; lazy; no auto-confirm; no auto-refund)
- **Given** `PENDING_PAYMENT` past `expiresAt`,
- **When** lazy expiry,
- **Then** `→EXPIRED`; seats released; user "booking expired, select seats again"; no auto-confirm; no auto-refund; shown honestly; **`EXPIRED→MANUAL_REVIEW` only on later verified payment + not held.** 
- **Source:** `USER-JOURNEY.md` §2.5; `ARCHITECTURE.md` §8; `design.md` §3; `DATABASE.md` §12.

### `MANUAL_REVIEW`  (approved **A3**; restated; see §8 `AC-PAY-*`)

#### `AC-BOOKING-11` (success + edge — `MANUAL_REVIEW` full semantics; no invented resolution)
- **Given** payment **verified** **but** hold expired / booking already `EXPIRED` / seats no longer held (released or re-taken),
- **When** processed,
- **Then** booking → **`MANUAL_REVIEW`**; **payment `PAID`**; **payment `PAID` first then booking update; loser→`MANUAL_REVIEW`**; **no seat re-assigned; no alternative seat; no automatic confirm; no automatic refund; no cancellation; no promise of seat; no ticket**; **passenger notified** (email review notice + `MANUAL_REVIEW` page; no `confirmationEmailSentAt`; **no pinned notification field; no `notifications` collection; no `manualReview` subdoc**); `expiresAt` past; immutable `bookings.seats[]` snapshot kept; **departure seats untouched; `bookingId` back-refs for this booking not retained**; `totalMinor`/`fareSnapshot`/`currency` unchanged; **admin identifies `status=MANUAL_REVIEW`; paid-but-not-confirmable; `U5` resolution PENDING; no transitions out pinned; no `resolvedAt`/`resolvedBy`; no resolution endpoint pinned; manual refund outside app.** 
- **Trigger reconciliation.** `requirements.md`#10/`AGENTS.md` "paid after expiry **and** seat unavailable"; `design.md`/`ARCHITECTURE.md` "already `EXPIRED` **or** seats released/no longer held"; **hold-active + seats-held required for `CONFIRMED`**; lazy expiry first; **precedence vs `PAYMENT_FAILED` NOT PINNED** (`DATABASE.md` C-6; `API-C3`; `API.md` §20). **Nothing invented.** 
- **Source:** `requirements.md` finalized #10; `AGENTS.md` §7; `ARCHITECTURE.md` §9/§10; `design.md` §3; `USER-JOURNEY.md` §2.5/2.6/§4.5; `DATABASE.md` §22; `API.md` §20; **A3 resolved**.

### Read own bookings + ownership + non-goals

#### `AC-BOOKING-12` (success + authorization — own booking history; newest first; honest status; 404 others; no cancel/refund)
- **Given** a passenger,
- **When** `GET /api/bookings`, `GET /api/bookings/:id`,
- **Then** **own only** (`userId==caller`, else **404**); **newest first**; **lazy expiry re-evaluated**; real status shown (`PENDING_PAYMENT`,`CONFIRMED`,`EXPIRED`,`PAYMENT_FAILED`,`MANUAL_REVIEW`); fare snapshot, seats, names, `totalMinor`,`currency`,`expiresAt`,`confirmationEmailSentAt`, payment link/record; **no fake ticket**; empty→`data:[]` + "You have no bookings yet"; **no cancellation; no refund; no waitlist**; `status` filter/which statuses **U7 PENDING**; **ticket format `U1`/`AR-7` PENDING**; pagination. 
- **Source:** `USER-JOURNEY.md` §2.6/§2.7; `design.md` §4; `ARCHITECTURE.md` §6; `API.md` §9.

#### `AC-BOOKING-13` (failure + edge — double-click/repeated submit → one booking; no duplicate charge; no duplicate email)
- **Given** repeated identical submits / retries,
- **When** booking + payment callbacks run,
- **Then** **atomic claim + idempotency → exactly one booking; no duplicate seat; no duplicate charge; no duplicate confirmation email**; loser `409`; repeated callbacks no-op; no invented idempotency-key; **confirmation sent once** (`confirmationEmailSentAt`). 
- **Source:** `USER-JOURNEY.md` §5; `ARCHITECTURE.md` §9; `DATABASE.md` §18/§21; `AGENTS.md` §7.

#### `AC-BOOKING-14` (edge — payment retry; hold unaffected; pending only; prior attempts not pinned)
- **Given** a `PENDING_PAYMENT`, unexpired booking with seats still held,
- **When** `POST /api/bookings/:id/payments` (owner; no body; no client amount),
- **Then** **re-check lazy expiry + `PENDING_PAYMENT` + `expiresAt>now` + seats still held**; create **new `payments` `INITIATED`** (new unique `tran_id`; server re-uses booking total; **hold `expiresAt` unaffected**; **no hold extension**); re-initiate SSLCommerz; **not retry for `CONFIRMED`/`EXPIRED`/`PAYMENT_FAILED`/`MANUAL_REVIEW`**; errors `409 BOOKING_EXPIRED`/`SEAT_UNAVAILABLE`/`DUPLICATE_REQUEST`,`401`,`403`,`404`,`500`; **handling of prior `INITIATED` attempts + `attemptNumber` NOT PINNED; no invented field.** 
- **Source:** `design.md` §4; `ARCHITECTURE.md` §9; `DATABASE.md` §20/§21; `API.md` §9.

#### `AC-BOOKING-15` (non-goal — no cancellation; no refund; no waitlist; no seat reassignment)
- **Given** any booking/state,
- **When** cancellation, refund, waitlist, or seat-reassignment is attempted/queried,
- **Then** **not available; no `DELETE /bookings`; no cancel; no refund; no refund dashboard; no `CANCELLED`/`REFUNDED`/`WAITLISTED`; no seat reassignment; no alternative seat; no automatic refund**; `MANUAL_REVIEW` manual handling `U5` PENDING; **manual refund outside app**; no admin cancellation/refund in-app. 
- **Source:** `requirements.md` §Out of scope; `AGENTS.md` §0; `USER-JOURNEY.md` §4.5/§7; `API.md` §23.

### Booking data / schema facts (carried from `DATABASE.md`, no code)

#### `AC-BOOKING-16` (edge — booking shape; immutable snapshot; no invented fields)
- **Given** a persisted booking,
- **When** read,
- **Then** `PENDING_PAYMENT` default; `userId`,`departureId`,`status`,`seats[]`(`seatNumber`,`passengerName`,`priceMinor`,`_id:false`,unique),`fareSnapshot`(`amountMinorPerSeat`,`currency`,`_id:false`),`totalMinor`,`currency`,`expiresAt`,`confirmationEmailSentAt`,`createdAt`,`updatedAt`; **seat lines + fare snapshot immutable; no client-set; no cancellation/refund fields; no `paymentId` reverse; no `pnr`; no `seatClass`; no `manualReview` subdoc; no `resolved*`; no `idempotencyKey`; no extra passenger fields (A6);** 1 booking:1 departure; N payments:1 booking; duplicate-seat prevention on `departure`, not booking unique index; `(userId,createdAt)`,`(status,expiresAt)`,`(departureId,status)`; **no TTL on `bookings`.** 
- **Source:** `DATABASE.md` §12/§13/§23; `ARCHITECTURE.md` §7/§8. *(Naming choices like `priceMinor`,`amountMinorPerSeat`,`paymentRedirectUrl`,`fareSnapshot` field names marked not-pinned where so flagged; pinned content retained.)*

---

## 8. SSLCommerz Payment  (`AC-PAY`)

**Scope.** **SSLCommerz sandbox first; behind a replaceable provider interface** (`requirements.md` #4/finalized #4; **AD-7 PENDING**); **no other provider approved**; provider field `sslcommerz`. **Server is only authority; never mark paid from client; never trust client/URL/IPN; re-verify server-side with SSLCommerz.** Payment = **attempt**; **N payments : 1 booking**; **no `booking.paymentId`.** **Integer minor units + explicit `currency` (A1 PENDING); `amountMinor == bookings.totalMinor`; currency match; server-computed amount; browser never supplies amount.** `payments.status`: **`INITIATED | PAID | PAYMENT_FAILED`**; no `REFUNDED`/`CANCELLED`/`MANUAL_REVIEW` on payment; **`MANUAL_REVIEW` + `PAID` valid combo.** **Idempotent + replay-safe; unique `providerTxnId`; no raw payloads/card/secrets; no automatic refund; no cancellation.** (`ARCHITECTURE.md` §9; `design.md` §3/§4; `DATABASE.md` §13/§20–22; `AGENTS.md` §7.)

**Provider interface (not app code).** `initiate(booking, amount, currency, callbackUrls) → redirectUrl`; `verify(transactionId) → { status, amount, currency, providerTxnId }`. (`ARCHITECTURE.md` §9.)

**Pending.** **A1** currency; **AD-7** provider impl; exact **provider-status mapping**; **`PAYMENT_FAILED` target naming** (`API-C2`; `DATABASE.md` C-5); **`PAYMENT_FAILED`-vs-`EXPIRED` ordering**; **`MANUAL_REVIEW`-vs-failure ordering**; **`providerTxnId` scope** + provider-side ids (`val_id`/`sessionkey`/`bank_tran_id`) storage; **payment retry prior-`INITIATED`**; **`attemptNumber`**; **`paymentRedirectUrl` name**; **CSRF/cookie for browser callbacks**; **payment-level `PENDING` vs stored `INITIATED` display**; **`verifiedAt`/`paidAt`**; admin payment monitoring exact paths (`U6`/`U7`); **no invented signature scheme.** Cross-ref `API.md` §10/§15/§19/§21; `DATABASE.md` §13/§25.

### Payment states

#### `AC-PAY-01` (success — payment `INITIATED`; no standalone public initiation; no client amount)
- **Given** a created `PENDING_PAYMENT` booking + server total,
- **When** payment is initiated (via `POST /api/bookings` or `POST /api/bookings/:id/payments`; **no separate standalone `POST /payments` in baseline**),
- **Then** `payments` doc created **`INITIATED`**; **unique `tran_id`/`providerTxnId` server-generated; server amount; server credentials; provider replaceable; `provider` not trusted from client; no raw payload stored;** return SSLCommerz **redirect URL**; booking stays `PENDING_PAYMENT`; hold `expiresAt` unaffected. 
- **Source:** `ARCHITECTURE.md` §9; `design.md` §3/§4; `DATABASE.md` §13/§20; `requirements.md` #4.

#### `AC-PAY-02` (success + edge — `→PAID`; server re-verify; check status+amount+currency+txn; paid-first; idempotent)
- **Given** a payment callback (IPN or browser) for a known `tran_id`,
- **When** server processes,
- **Then** **lazy expiry first**; look up `payments` by **`tran_id`; reject unknown**; **call SSLCommerz validation API (not return URL); verify `status` + `amount` + `currency` + `transaction id` vs stored payment + booking**; `amountMinor == totalMinor`; `currency` match; **payment→`PAID` conditional; unique `providerTxnId`; paid-idempotent; payment marked `PAID` BEFORE booking `→CONFIRMED`**; then conditional `PENDING_PAYMENT→CONFIRMED` (unexpired + seats held); **loser→`MANUAL_REVIEW`**; **repeated callbacks no-op; no duplicate confirmation email.** 
- **Source:** `ARCHITECTURE.md` §9; `design.md` §3; `AGENTS.md` §7; `DATABASE.md` §21.

#### `AC-PAY-03` (failure — `PAYMENT_FAILED`; verified failure; seats released; no auto-refund; ordering not pinned)
- **Given** verified payment failure,
- **When** processed,
- **Then** payment→**`PAYMENT_FAILED`** (conditional); booking→**`PAYMENT_FAILED`** (conditional; seats **released**; no confirm); user "Payment failed... seats were not booked." / cancelled variant; **no automatic refund; no cancellation**; **`PAYMENT_FAILED`-vs-`EXPIRED` ordering NOT PINNED**; **booking-vs-payment `PAYMENT_FAILED` target naming + exact provider mapping NOT FULLY PINNED** (`API-C2`; `C-5`); **no invented `REFUNDED`.** 
- **Source:** `USER-JOURNEY.md` §2.5; `ARCHITECTURE.md` §9; `design.md` §3; `DATABASE.md` C-5/§21; `API.md` API-C2.

#### `AC-PAY-04` (failure + edge — unverified/unknown/unverifiable changes NOTHING; no invented signature; no trust)
- **Given** unknown `tran_id`, unverifiable provider result, mismatched amount/currency/txn, can't reach provider, or failure callback that can't be verified,
- **When** callback received,
- **Then** **no state change; no seat release; no confirm; no `PAYMENT_FAILED` from unverified**; reject unknown `tran_id`; **not mark paid from client callback alone**; **no invented signature scheme** (SSLCommerz validation API; exact provider signing NOT PINNED); provider responses untrusted; generic error; nothing promised. 
- **Source:** `ARCHITECTURE.md` §9; `design.md` §3/§4; `AGENTS.md` §7; `USER-JOURNEY.md` §5.

#### `AC-PAY-05` (success + edge — `MANUAL_REVIEW` payment `PAID` + booking `MANUAL_REVIEW`; no refund; no reassign)
- **Given** valid verified payment but booking `EXPIRED`/hold expired/seats no longer held,
- **When** processed,
- **Then** payment **`PAID`** + booking **`MANUAL_REVIEW`**; **no auto confirm; no auto-refund; no alternative seat; no seat re-claim; no promise; no `REFUNDED`;** passenger notified; admin identifies; `U5` PENDING; no transitions pinned. (Cross-ref `AC-BOOKING-11`; **A3 resolved.**) 
- **Source:** `requirements.md` finalized #10; `ARCHITECTURE.md` §9; `DATABASE.md` §22; `API.md` §20; `USER-JOURNEY.md` §2.5/2.6.

#### `AC-PAY-06` (PENDING U5 — `MANUAL_REVIEW` admin resolution not specified; no cancellation/refund in app)
- **Given** a `MANUAL_REVIEW` booking,
- **When** admin acts,
- **Then** admin can **identify** it; **no automatic confirm; no automatic refund; no in-app refund; manual refund outside app; no cancellation; no transitions out pinned; no `resolved*`; no resolution endpoint pinned; `U5` PENDING.** 
- **Source:** `USER-JOURNEY.md` U5/§4.5; `ARCHITECTURE.md`; `requirements.md`; `DATABASE.md` §22; `API.md` API-C4.

### Callbacks (IPN + browser) — public, verification required

#### `AC-PAY-07` (success + authorization + edge — `POST /api/payments/sslcommerz/ipn`; form-urlencoded; not session; verify; idempotent; 200)
- **Given** SSLCommerz IPN,
- **When** `POST /api/payments/sslcommerz/ipn` (`application/x-www-form-urlencoded`; provider fields incl. `tran_id`,`status`,`amount`,`currency`; all untrusted),
- **Then** **not session-auth; authenticity via server-side verification;** process per `AC-PAY-02`/`03`; **repeated IPN no-op; no duplicate email;** **200** ack; **400** unknown/unverifiable; **500**; **CSRF not relied on; provider verification for trust;** no secrets logged; no raw payload stored. 
- **Source:** `ARCHITECTURE.md` §9; `design.md` §4; `DATABASE.md` §20; `API.md` §10.

#### `AC-PAY-08` (success + authorization + edge — `GET /api/payments/sslcommerz/success`; verify server-side; then redirect; no confirm-from-URL; `U8`/`U1` pending)
- **Given** browser return success,
- **When** `GET /api/payments/sslcommerz/success`,
- **Then** **not trusted; verify transaction with SSLCommerz first; never confirm from query params;** then redirect to confirmation/ticket or `MANUAL_REVIEW` review page; **idempotent; `MANUAL_REVIEW` no ticket;** **exact redirect target `U8` PENDING; ticket format `U1` PENDING;** no session trust; no invented `CANCELLED`. 
- **Source:** `ARCHITECTURE.md` §9; `design.md` §4; `USER-JOURNEY.md` §2.5/2.6; `API.md` §10.

#### `AC-PAY-09` (failure + authorization + edge — `GET .../fail`, `GET .../cancel`; no unverified release; no `CANCELLED`; no auto-refund)
- **Given** browser `/fail` or `/cancel`,
- **When** called,
- **Then** **browser-reachable but untrusted; do NOT release another user's seats because a URL was opened; require authenticated owner session OR verify transaction with SSLCommerz first;** **a failure callback that cannot be verified changes nothing;** verified-failure (+owner/verified) → **booking `PAYMENT_FAILED` + release seats**; payment `PAYMENT_FAILED` per `C-5`/mapping pending; **no `CANCELLED` booking/payment; no cancellation; no automatic refund;** `design.md` baseline "mark failed, release seats." **Ordering vs `EXPIRED` NOT PINNED.** 
- **Source:** `ARCHITECTURE.md` §9; `design.md` §4; `USER-JOURNEY.md` §2.5; `DATABASE.md` §21; `API.md` §10.

### Payment retry

#### `AC-PAY-10` (success + edge — retry pending; new attempt; hold unaffected; prior `INITIATED` not pinned; no auto-retry; no auto-refund)
- **Given** `PENDING_PAYMENT`, unexpired, seats held (owner),
- **When** `POST /api/bookings/:id/payments`,
- **Then** new `INITIATED` + new `tran_id`; server total; hold `expiresAt` **unaffected**; re-initiate; not for other states; errors `409 BOOKING_EXPIRED`/`SEAT_UNAVAILABLE`; **prior `INITIATED` handling + `attemptNumber` NOT PINNED; no invented field; no auto-retry; no auto-refund.** (Cross-ref `AC-BOOKING-14`.) 
- **Source:** `design.md` §4; `ARCHITECTURE.md` §9; `DATABASE.md` §20/§21; `API.md` §9.

### Server authority / no trust / no invented provider details

#### `AC-PAY-11` (authorization + edge — never trust client; no raw payloads; no provider-secret storage; no invented mapping; no auto-refund/cancel)
- **Given** any payment flow,
- **When** reading request or provider data,
- **Then** **never trust client `paymentStatus`,`amount`,`currency`,`status`,`price`,`total`; server re-verifies; unknown `tran_id` rejected;** **no raw IPN body/card/CVV/full gateway payload/secrets/bank details stored or logged;** `providerTxnId` pinned; **provider-side ids NOT PINNED; no invented provider-status mapping; no invented signature; no invented idempotency-key;** **no `REFUNDED`/`CANCELLED`; no automatic refund; no cancellation; no refund dashboard; `MANUAL_REVIEW` is booking-level.** 
- **Source:** `AGENTS.md` §6–7; `ARCHITECTURE.md` §9/§11; `DATABASE.md` §13/§25; `design.md`.

#### `AC-PAY-12` (edge — no multi-document transaction required; payment PAID first; safe ordering; no invented locking)
- **Given** payment + booking multi-doc updates,
- **When** ordering,
- **Then** **no multi-document transaction required** (atomic single-doc + unique + conditional + idempotency + ordering + `MANUAL_REVIEW` safe outcome); **payment `PAID` before booking `CONFIRMED`;** external provider calls **outside** any DB transaction; transactions supported on Atlas replica set but **not required**; `ARCHITECTURE.md` §9 "if added later wrap payment+booking"; no read-then-write; no invented lock. 
- **Source:** `ARCHITECTURE.md` §9; `DATABASE.md` §19/§21; `AGENTS.md` §7.

#### `AC-PAY-13` (PENDING A1 — money; integer minor; explicit currency; no floats; value not hardcoded)
- **Given** payment amounts,
- **When** sent/stored/verified,
- **Then** **integer minor units; no floats; explicit `currency`; `amountMinor==totalMinor`; currency match + provider-verified; `currency` value PENDING A1 (BDT+poisha PROPOSED, not approved; nothing hardcoded); provider configured to match (not invented).** 
- **Source:** `AGENTS.md` §7; `requirements.md`; `DATABASE.md` §13; `design.md` A1.

---

## 9. Email  (`AC-EMAIL`)

**Scope.** **Resend; backend-only; no public email-send endpoints; not a source of truth; not stored in a `notifications` collection; sent after DB commit; awaited; short timeout; no queue/outbox (AD-9); no cron.** **Triggers (approved `ARCHITECTURE.md` §10):** registration verification; resend verification; booking confirmed; `MANUAL_REVIEW` review notice. **No passwords/tokens/payment payloads in email/logs;** SPF/DKIM + no-reply operational. Verification token + session token **not** in email beyond purpose. **Email failure must not roll back account/booking;** `confirmationEmailSentAt` set **only after success**; repeated callback no resend; **no duplicate email;** **resend-confirmation exact endpoint PENDING; AR-6 retry pending; no cron sweep.** (`requirements.md` #5/finalized #5; `ARCHITECTURE.md` §10; `USER-JOURNEY.md` §1.1/1.2/2.6; `DATABASE.md` §4/§5/§12.)

**Pending.** **A9** password reset (not built); **U1** ticket format/reference; **AR-6** retry policy; **AD-9**; **no `MANUAL_REVIEW` notification field; no `notifications`;** **`confirmationEmailSentAt`-style tracking for `MANUAL_REVIEW` email not pinned;** **resend-confirmation endpoint not pinned; no email admin endpoints;** no PNR/QR; no invented sender/reply-to beyond operational no-reply. Cross-ref `API.md` §9(Email)/§21; `DATABASE.md` §25.

### Verification email

#### `AC-EMAIL-01` (success + failure — registration verification email; resend; no rollback; no enumeration)
- **Given** registration/resend,
- **When** verification email is sent (Resend; hashed single-use token link; token expiry **AR-4 PENDING**, 24h PROPOSED; no raw token stored),
- **Then** user told to check email; **send failure doesn't roll back account; resend available;** rate-limited (**AR-2**); no token in logs; no enumeration. *(Exact template/strings not fully pinned.)*
- **Source:** `USER-JOURNEY.md` §1.1/1.2; `ARCHITECTURE.md` §5/§10; `design.md` §3.

#### `AC-EMAIL-02` (edge — token hygiene)
- **Given** verification email,
- **When** generated,
- **Then** **32 random bytes; SHA-256 hash stored; raw token only in emailed link; single-use; expiring; not logged; not returned;** `emailVerifiedAt` server-set. (`ARCHITECTURE.md` §5; `DATABASE.md` §5.)
- **Source:** `ARCHITECTURE.md` §5; `AGENTS.md` §6.

### Booking confirmation email

#### `AC-EMAIL-03` (success — confirmation/digital ticket after `CONFIRMED`; content; idempotent; no fake)
- **Given** `PENDING_PAYMENT→CONFIRMED`,
- **When** after DB commit,
- **Then** **Resend confirmation to account address;** includes **booking id, status, train, route, `departureAt`, seat numbers, `passengerName`s, `totalMinor`, `currency`, fare snapshot** (+ `confirmationEmailSentAt`); sent **after commit; awaited; short timeout;** `confirmationEmailSentAt` set **only after successful send**; **repeated IPN doesn't resend;** **no fake confirmation;** **ticket format `U1` PENDING; no invented PNR/QR/PDF;** **no `CANCELLED`/`REFUNDED`.** 
- **Source:** `USER-JOURNEY.md` §2.6; `ARCHITECTURE.md` §10; `DATABASE.md` §12; `requirements.md` #5.

#### `AC-EMAIL-04` (failure + edge — email failure doesn't roll back; resend; no duplicate; no cron; AR-6 pending)
- **Given** confirmation send fails after booking `CONFIRMED`,
- **When** handled,
- **Then** **booking stays `CONFIRMED`; `confirmationEmailSentAt` not set; safe error logged;** user shown "Booking confirmed, but the email could not be sent" + resend option; **no rollback; no duplicate on retry; no cron sweep; no outbox; no auto-resend guarantee; `AR-6` retry PENDING; `MANUAL_REVIEW` notification independent.** 
- **Source:** `USER-JOURNEY.md` §2.6; `ARCHITECTURE.md` §10; `DATABASE.md` §12.

#### `AC-EMAIL-05` (PENDING — resend-confirmation exact endpoint not in approved baseline)
- **Given** a confirmed booking with failed email,
- **When** user resends,
- **Then** allowed per journey/`ARCHITECTURE.md` §10 ("allow a resend from the booking page"); **no explicit `POST /bookings/:id/resend-email` in approved baseline; exact path/payload `NOT PINNED`; `AR-6` pending; no invented endpoint; no duplicate email.** 
- **Source:** `USER-JOURNEY.md` §2.6; `ARCHITECTURE.md` §10/AR-6; `API.md` §9(Email); `design.md` §4.

### `MANUAL_REVIEW` notice

#### `AC-EMAIL-06` (success — review notice; no seat; no auto-refund; no `confirmationEmailSentAt`; no notifications collection)
- **Given** `→MANUAL_REVIEW`,
- **When** notification runs,
- **Then** **review-notice email** ("Payment received. Your booking needs review."; no seat assigned; no automatic refund; support will follow up); **no ticket;** no `confirmationEmailSentAt`; **no pinned notification field; no `notifications` collection; no invented retry;** admin identifies. 
- **Source:** `ARCHITECTURE.md` §10; `USER-JOURNEY.md` §2.6; `requirements.md` finalized #10; `DATABASE.md` §12/§22.

### No public email API + no extra triggers

#### `AC-EMAIL-07` (authorization + non-goal — no public email endpoints; no invented triggers; backend-only; no secrets in email)
- **Given** any caller,
- **When** attempting to send email / trigger notifications,
- **Then** **no dedicated public "send email" REST endpoint; no admin email-trigger endpoint; email is server-side side effect only; no `notifications` collection; no outbox; no invented triggers; no passwords/tokens/full payment payloads in email; no no-`from` invention (operational no-reply; SPF/DKIM).** Public email-trigger **not** in approved contract. 
- **Source:** `ARCHITECTURE.md` §10; `API.md` §9(Email); `DATABASE.md` §27; `AGENTS.md` §6.

#### `AC-EMAIL-08` (PENDING A9 — no password-reset email unless approved)
- **Given** password reset,
- **When** attempted,
- **Then** **not built; no reset email; no `password_reset_tokens`; `A9` PENDING.** 
- **Source:** `design.md` §4/A9; `ARCHITECTURE.md` §5; `DATABASE.md` §5.

---

## 10. Passenger  (`AC-PASSENGER`)

**Scope.** `passenger` role (one role; self-register; verify; login; **verified before booking**; search; view seats; select seats; per-seat info **A6**; pay SSLCommerz; view **own** bookings/ticket; history; **no operator/admin**; **no cancel/refund**; no fare control; no capacity control; no payment-status trust; no price supply; server authority). `MANUAL_REVIEW` shown honestly; `PAYMENT_FAILED`/`EXPIRED` shown; no fake ticket. (`requirements.md` §Roles; `USER-JOURNEY.md` §0/§1/§2; `ARCHITECTURE.md` §6.) Cross-ref `AC-AUTH-*`, `AC-SEARCH-*`, `AC-SEATSEL-*`, `AC-BOOKING-*`, `AC-PAY-*`, `AC-EMAIL-*`, `AC-ROLE-06`.

**Pending (passenger-relevant).** **A1** currency; **A5** seat numbering; **A6** per-seat fields; **A9** reset; **A10** timezone; **U1** ticket format/reference; **U6** search; **U7** history coverage (all-labelled PROPOSED); **U8** post-payment landing; **U2** booked-departure edit (not passenger-editable anyway); **AR-2**; **AR-4**; **AR-7**; **C-4** unverified-login proposal. Nothing invented.

### Registration → verify → login (see §1; restated passenger-specific)

#### `AC-PASSENGER-01` (success/failure — passenger registration; mandatory verify; no admin self-create)
- **Given** visitor,
- **When** register,
- **Then** **`passenger`** created unverified; verification email; **verified required before booking**; invalid→400; duplicate email→409; email-fail→resend; **no public admin registration; can't self-promote.** 
- **Source:** `requirements.md`; `USER-JOURNEY.md` §1.1/1.2; `ARCHITECTURE.md` §5.

#### `AC-PASSENGER-02` (success/failure — login; session; role redirect; no enumeration; rate-limited)
- **Given** passenger credentials,
- **When** login,
- **Then** session cookie; role `passenger`→search/home; wrong creds same msg; unverified→booking blocked (proposal); rate-limited; logout clears. 
- **Source:** `USER-JOURNEY.md` §1.3/1.5; `ARCHITECTURE.md` §5.

### Passenger capabilities (positive)

#### `AC-PASSENGER-03` (success — search + select + pay + confirm + view own)
- **Given** verified passenger,
- **When** searching routes + date (`USER-JOURNEY.md` §2.1; `design.md` `/routes`,`/departures`),
- **Then** view future departures + fare + free seats; view seat map; select specific available seats; enter per-seat info (**A6**); **review; pay SSLCommerz; server-verified; `CONFIRMED` + confirmation email; view own ticket/history;** no price supply. 
- **Source:** `requirements.md` §Roles; `USER-JOURNEY.md` §2; `ARCHITECTURE.md` §6.

#### `AC-PASSENGER-04` (success/failure — own booking history; honest status; empty; 404 others; no cancel/refund)
- **Given** passenger,
- **When** `GET /api/bookings`, `GET /api/bookings/:id`,
- **Then** own only newest first; all/filtered statuses **U7**; empty→"You have no bookings yet" + search; other user's→**404**; expired/failed shown real; `MANUAL_REVIEW` shown; no cancel/refund; no fake ticket; `U1` pending. 
- **Source:** `USER-JOURNEY.md` §2.7; `ARCHITECTURE.md` §6; `design.md` §4.

### Passenger restrictions (negative / authorization)

#### `AC-PASSENGER-05` (authorization + non-goal — no operator/admin; no fare/capacity; no cancel/refund; no cross-user)
- **Given** passenger,
- **When** accessing operator/admin endpoints/pages, setting fares, changing capacity, blocking seats, managing trains/routes/departures/users, cancelling, refunding, waitlisting, accessing another user's data,
- **Then** **403 `FORBIDDEN`** (wrong role) / **404** (out-of-scope/other-user); no changes; **no cancellation; no refund; no waitlist; no seat-class; no per-person-cap; no fare editing; no capacity change; no cross-user; no payment-status trust; no price supply.** 
- **Source:** `requirements.md` §Roles + Out of scope; `USER-JOURNEY.md` §0/§7; `ARCHITECTURE.md` §5/§6; `AGENTS.md` §7.

#### `AC-PASSENGER-06` (edge — verified required for booking; no booking while unverified; nothing claimed)
- **Given** unverified passenger,
- **When** booking/seat-claim/payment attempted,
- **Then** **`403 EMAIL_NOT_VERIFIED`**; no claim; no payment; no invented bypass; verification resend; mandatory verification approved. 
- **Source:** `requirements.md`; `ARCHITECTURE.md` §5; `USER-JOURNEY.md` §1.3/2.3.

### Passenger-facing states (cross-cutting; see `USER-JOURNEY.md` §2.5/§5 + `AC-*`)

#### `AC-PASSENGER-07` (success/failure/edge — payment + hold outcomes shown honestly to passenger)
- **Given** payment/hold events,
- **When** passenger returns,
- **Then** honest states: success→confirmation+email; failed→`PAYMENT_FAILED`+seats released+retry; cancelled→released (if verified + owner; unverified cancel changes nothing; no `CANCELLED` status); closed gateway→`PENDING_PAYMENT` until expiry; hold expired→`EXPIRED`+released; seat taken→no booking/no charge; **paid-after-expiry→`MANUAL_REVIEW`+notified+no alt+no auto-refund+no ticket;** duplicate→idempotent; gateway unreachable→try again no confirm; email-fail→confirmed+resend; **no fake.** 
- **Source:** `USER-JOURNEY.md` §2.5/§2.6/§5; `ARCHITECTURE.md` §9/§10; `DATABASE.md`.

#### `AC-PASSENGER-08` (edge — no cancellation; no refund; no waitlist; no seat class; no per-person cap; no multi-leg; no real-time)
- **Given** any passenger action,
- **When** attempting non-goal,
- **Then** not available; no cancellation; no refund; no waitlist; no seat class; no per-person cap; no capacity change; no multi-leg; no real-time maps; no invented rule. 
- **Source:** `requirements.md` §Out of scope; `USER-JOURNEY.md` §7; `AGENTS.md` §0.

---

## 11. Operator  (`AC-OPERATOR`)

**Scope.** `operator` role; **only assigned trains** (`train.operatorId == caller`); manage **own trains' schedules/departures** + **seat availability**; **view own seat maps**; **no fares**; **no user management**; **no other operators' trains**; **no capacity change**; **no cancellation**; **no payments**; **no admin**; **not real-time**. Scope enforced **server-side**; out-of-scope→**404**; admin-only→**403**; no UI-only control. (`requirements.md` §Roles/finalized #8; `USER-JOURNEY.md` §3; `ARCHITECTURE.md` §5/§6/§8.)

**Pending.** **U3** exact operator CRUD on schedules (baseline own + admin; creation pending; delete pending; nothing invented); **U2/AR-8** editing/deleting booked departure; **U4** operator creation vs promotion; **A7** one operator per train; **A8** block/unblock-unsold semantic + can-block-while-held (can't per filter); **A12** operator manifest + passenger names; **A13** departure cancellation (not built); **A10**; no operator payment access. Cross-ref `API.md` §8/§11; `DATABASE.md` §25. **Role-casing contradiction `C-2`/`API-C5`** reported (`USER-JOURNEY.md` `OPERATOR`; lowercase wins; journey prose shows `role is OPERATOR`, binding lowercase `operator`).

### Login + dashboard scope

#### `AC-OPERATOR-01` (success + authorization — operator login; own dashboard; scope; no trains)
- **Given** operator,
- **When** login → dashboard,
- **Then** role `operator`; lands operator dashboard; **only own assigned trains**; **no trains → empty + "No trains are assigned to you yet. Contact an admin."**; not operator→**403**; **no dedicated `/operator/dashboard` aggregate endpoint in approved baseline; dashboard composed of scoped endpoints; `NOT PINNED`; nothing invented.** 
- **Source:** `USER-JOURNEY.md` §3.1/3.2; `ARCHITECTURE.md` §6; `API.md` §11.

#### `AC-OPERATOR-02` (authorization — scope on every request; out-of-scope→404; admin-only→403; no leak)
- **Given** operator requesting another operator's train/departure/seat-action/manifest or admin-only resource,
- **When** request made,
- **Then** scope re-checked server-side; out-of-scope→**404**; admin-only→**403**; unauth→**401**; no existence leak; no other-operator reads. 
- **Source:** `USER-JOURNEY.md` §1.4/§3.2/§3.4; `ARCHITECTURE.md` §5.

#### `AC-OPERATOR-03` (authorization — operator has no fare access; cannot set fares; no user mgmt; no capacity; no other trains; no cancellation; no payments)
- **Given** operator,
- **When** reading fare records / fare management, setting `PUT /api/routes/:id/fare`, managing users/roles/operator assignment, changing capacity (≠100), editing fare, accessing payments, cancelling/refunding, touching other operators' data,
- **Then** **no access to fares; cannot set fares; 403; no changes; fares admin-only; no user mgmt; capacity fixed 100; no payment monitoring; no cancellation/refund.** *(Public `GET /api/departures` returns `fare` as public catalog data to any caller; not operator fare access; exact operator `fare` exposure not pinned; cannot set; see `AC-ROLE-09`.)*
- **Source:** `requirements.md` §Roles/finalized #8; `USER-JOURNEY.md` §3.3/3.4; `ARCHITECTURE.md` §6. *(Reconcile `API.md` internal not-pinned note: binding approved = no operator fare access; reported.)*

### View assigned trains

#### `AC-OPERATOR-04` (success + edge — view own assigned trains; hidden out-of-scope; no fare)
- **Given** assigned trains,
- **When** `GET /api/trains`, `GET /api/trains/:id`,
- **Then** own only; train `code`,`name`,`operatorId`; **no fares; no user mgmt; no capacity; no other operators**; out-of-scope→404; empty→empty state; **no invented aggregate.** 
- **Source:** `design.md` §4; `ARCHITECTURE.md` §6; `DATABASE.md` §9.

### Manage assigned train schedules (departures; **U3/U2 PENDING**)

#### `AC-OPERATOR-05` (success + validation + authorization + PENDING — create/edit own departures; concrete; unique; no booked edit; no capacity/fare; scope)
- **Given** operator + own train,
- **When** create/edit departure (`trainId`,`routeId`,`departureAt` UTC; `POST /api/departures` / `PATCH /api/departures/:id`; **U3 pending; baseline own + admin; nothing invented**),
- **Then** own train only (→404); **concrete dated; unique `(trainId,departureAt)` → 409 "A departure already exists at this time"; invalid schedule→400; nothing saved;** view upcoming + past; exactly **100** seats created; **no capacity edit; no fare; no `status`; no `schedules` collection; recurring A4 PENDING;** **editing a booked departure blocked — `departureAt`/`routeId` not changed once any booking exists (AR-8; U2 PENDING); no silent change; no cancellation;** **operator delete pending U3 + U2/AR-8; not invented.** 
- **Source:** `USER-JOURNEY.md` §3.3; `ARCHITECTURE.md` §8; `design.md` §4; `DATABASE.md` §10; `API.md` §5; `USER-JOURNEY.md` U2/U3.

#### `AC-OPERATOR-06` (authorization — operator cannot create/edit train itself as admin; cannot manage routes/fares; train edits admin + U3)
- **Given** operator,
- **When** `POST /api/trains`, `PATCH /api/trains/:id`, `POST /api/trains/:id/operator`, route/fare mutations,
- **Then** **operator train CRUD U3 PENDING; baseline operator read-own only + admin full;** **train create/edit/delete + route + fare + operator-assignment = admin;** out-of-scope→404; nothing invented. 
- **Source:** `requirements.md`; `design.md` §4; `ARCHITECTURE.md` §6; `API.md` §4; `USER-JOURNEY.md` U3.

### Manage seat availability (**A8 PENDING**; sold can't be blocked; atomic; scope)

#### `AC-OPERATOR-07` (success + failure + authorization + PENDING A8 — block/unblock unsold; sold can't be changed; no capacity; scope; atomic)
- **Given** operator own departure (or admin),
- **When** `POST /api/departures/:id/seats/:seatNumber/block` / `POST /api/departures/:id/seats/:seatNumber/unblock`,
- **Then** **block atomic `→BLOCKED` only where `bookingId==null`; unblock `→AVAILABLE` only where `bookingId==null`.** **Sold seat cannot be blocked/changed ("This seat is already booked and cannot be blocked");** seat sold concurrently→rejection after atomic re-check; invalid seat→400; out-of-scope→404; **blocked excluded from claims; capacity stays 100; no seat-class; no cancellation;** "Block succeeds→blocked; Unblock→available; All seats sold→read-only"; **`A8` semantic + `U3` PENDING; no invented rules; not real-time.** 
- **Source:** `USER-JOURNEY.md` §3.4; `ARCHITECTURE.md` §8; `design.md` §4; `DATABASE.md` §11; `design.md` A8; `API.md` §8.

### Operator manifest (**A12 PENDING**)

#### `AC-OPERATOR-08` (PENDING A12 — read-only manifest own departures; no fare; no extra PII; nothing invented)
- **Given** operator own departure,
- **When** `GET /api/departures/:id/manifest`,
- **Then** **read-only manifest (seat + `passengerName`) for own departures; `A12` PENDING** (proposed; not approved); no fare; no other PII; no booking edits; out-of-scope→404; **baseline endpoint; `A12` + `U3` pending; nothing invented; admin can view.** 
- **Source:** `design.md` §4; `USER-JOURNEY.md` §3.4; `ARCHITECTURE.md` §6; `design.md` A12; `API.md` §8/§11.

### Operator restrictions (non-goals)

#### `AC-OPERATOR-09` (authorization + non-goal)
- **Given** operator,
- **When** attempting fares, user mgmt, other trains, capacity change, cancellation, refund, waitlist, seat-class, payment access, admin actions, departure cancellation (`A13`),
- **Then** not available; 403/404; no changes; no invented scope. 
- **Source:** `requirements.md`; `USER-JOURNEY.md` §3/§7; `ARCHITECTURE.md` §6; `AGENTS.md` §0.

---

## 12. Admin  (`AC-ADMIN`)

**Scope.** `admin`; **full platform access**, still **server-validated**; manage **users/roles**, **operator assignments**, **routes**, **trains**, **fares**, **departures**, **block/unblock**, **manifests**; **monitor bookings + payments**; **no cancellation; no refunds in-app; no invented admin endpoints; no public admin signup.** Exact admin list paths/filters **U6/U7 NOT PINNED**; `MANUAL_REVIEW` resolution **U5 PENDING**; no `/admin/*` invented; no dedicated `/admin/dashboard` aggregate pinned. (`requirements.md` §Roles; `USER-JOURNEY.md` §4; `ARCHITECTURE.md` §5/§6; `design.md` §4; `API.md` §12/§13.)

**Pending.** **U4** operator creation vs promotion; **A11** first admin (seed/env; no public); **A7**; **removing last admin NOT PINNED**; **U5** `MANUAL_REVIEW` resolution; **U6/U7** filtering/status; **U2/AR-8** booked-departure edit/delete; **A13**; **A8**; **A12**; **A1**; **A10**; admin monitoring exact paths not pinned; no `resolved*`; no cancellation/refund. Cross-ref `API.md` §12/§13/§21; `DATABASE.md` §25.

### Login + dashboard

#### `AC-ADMIN-01` (success + authorization — admin login; full access; no public signup; first admin pending; not admin→403)
- **Given** admin,
- **When** login → dashboard,
- **Then** role `admin`; admin dashboard; **not admin→403; unauth→401**; **no public admin registration; no no-admin-public-create;** **first admin seed/env `A11` PENDING; no endpoint;** **no dedicated `/admin/dashboard` aggregate endpoint in approved baseline; composed of admin endpoints; `NOT PINNED`; nothing invented.** 
- **Source:** `USER-JOURNEY.md` §4.1; `ARCHITECTURE.md` §6/§12; `requirements.md` §Roles; `API.md` §12.

### User + operator management (`U4`/`A11`/`A7` + last-admin pending)

#### `AC-ADMIN-02` (success + validation + authorization — list users; change role; effective immediately; invalid rejected)
- **Given** admin,
- **When** `GET /api/users` (`page`,`limit`, filtering **U6/U7**; `passwordHash` never returned) + `PATCH /api/users/:id/role { role }`,
- **Then** paginated list; role enum `passenger|operator|admin` lowercase; invalid→**400**; **not found→404; non-admin→403; unauth→401;** role change effective **immediately**; "Role changed"; **removing last admin NOT PINNED** (must decide; not asserted blocked/allowed); **operator assignment separate (`POST /api/trains/:id/operator`, admin); `U4` pending; no admin-create-user invented; no public admin.** 
- **Source:** `USER-JOURNEY.md` §4.2; `design.md` §4; `ARCHITECTURE.md` §5/§6; `API.md` §3.

#### `AC-ADMIN-03` (PENDING U4/A11/A7 — operator provisioning + first admin + one-operator not fully pinned)
- **Given** provisioning operator/admin,
- **When** admin acts,
- **Then** `PATCH /users/:id/role` (+ `POST /trains/:id/operator`) approved; **whether admin creates operator vs promotes `U4` PENDING; no admin-create-user endpoint invented; `A11` first admin PENDING; `A7` one-operator PENDING; removing-last-admin NOT PINNED; nothing invented.** 
- **Source:** `USER-JOURNEY.md` U4/§4.2; `design.md` §4/A7; `ARCHITECTURE.md` §6/§12; `API.md` §3.

### Routes + trains + fares (full; see §4 cross-refs)

#### `AC-ADMIN-04` (success + validation + authorization + non-goal — admin manage routes/trains/fares; no stations; no operator fare; no capacity; no cancellation)
- **Given** admin,
- **When** managing routes (`GET/POST/PATCH/DELETE /api/routes`, `PUT /api/routes/:id/fare`), trains (`GET/POST/PATCH/DELETE /api/trains`, `POST /api/trains/:id/operator`),
- **Then** full; unique route `(origin,destination)`; duplicate route rejected; unique `code`; duplicate train code rejected; **one fare per route; integer ≥1; no floats; zero/negative rejected; currency `A1` PENDING; applies new bookings only; existing keep snapshot; no fare history; no invented price; missing fare→"Fare not set"+blocked;** **no `stations`; no `schedules`; `routes`,`departures`; no capacity; no seat-class; no train `status`; no cancellation; no operator fare access; no invented cascade; DELETE-with-dependents NOT PINNED.** 
- **Source:** `requirements.md`; `USER-JOURNEY.md` §4.3; `design.md` §4; `ARCHITECTURE.md` §7/§8; `DATABASE.md`. *(Cross-ref `AC-TRAIN-*`.)*

### Schedules (all trains; see §4/§11 cross-refs)

#### `AC-ADMIN-05` (success + authorization + PENDING — admin full schedule management; no booked edit/delete; no cancellation; no capacity)
- **Given** admin,
- **When** `GET/POST/PATCH/DELETE /api/departures`, block/unblock, manifest, any train,
- **Then** full; concrete dated; unique `(trainId,departureAt)`; 100 seats; **no capacity edit; no fare; no `status`;** **booked-departure edit/delete `U2`/`AR-8` PENDING; no silent change; no cancellation; no `CANCELLED`; `A13` PENDING; no `schedules`; `A4` PENDING; `A8` PENDING; `A12` PENDING.** 
- **Source:** `USER-JOURNEY.md` §4.4; `ARCHITECTURE.md` §8; `design.md` §4; `API.md` §5/§12. *(Cross-ref `AC-TRAIN-10/11`, `AC-OPERATOR-05`.)*

### Booking + payment monitoring (`U5`/`U6`/`U7` + `MANUAL_REVIEW` pending; no cancellation/refund)

#### `AC-ADMIN-06` (success + authorization + PENDING — monitor bookings + payments; `MANUAL_REVIEW`; provider-unavailable honest; no cancel/refund; exact paths not pinned)
- **Given** admin,
- **When** monitoring bookings/payments (`USER-JOURNEY.md` §4.5; approved "all"; **exact admin list path + filters NOT PINNED; no `/admin/bookings`/`/admin/payments` invented; `U6`/`U7` PENDING**),
- **Then** filter/browse; open booking → status, seats, `passengerName`s, `totalMinor`,`currency`, payment record; payments view provider txn status; **stored payment `INITIATED`/`PAID`/`PAYMENT_FAILED`; admin display `PENDING`/`INITIATED` vs `PAID` wording (not a stored `PENDING`; `C-5`; exact wording NOT PINNED);** `MANUAL_REVIEW` **flagged clearly** paid-but-not-confirmable; **provider unavailable → status unavailable, no guessing;** read-only; **no cancellation; no refund; no auto confirm/refund; manual refund outside app; no invented admin action.** 
- **Source:** `USER-JOURNEY.md` §4.5; `ARCHITECTURE.md` §6; `DATABASE.md`; `API.md` §13; `design.md` §4.

#### `AC-ADMIN-07` (PENDING U5 — `MANUAL_REVIEW` identification + manual resolution outside app; no in-app refund/cancel; no transitions pinned)
- **Given** `MANUAL_REVIEW` booking,
- **When** admin reviews,
- **Then** query `status=MANUAL_REVIEW`; paid (`PAID`) but not confirmable; **no auto confirm/refund; manual refund outside app; no cancellation; no transitions out pinned; no `resolved*`; no `MANUAL_REVIEW`-resolution endpoint pinned; `U5` PENDING.** *(See `AC-PAY-06`, `AC-BOOKING-11`.)*
- **Source:** `USER-JOURNEY.md` U5/§4.5; `ARCHITECTURE.md`; `requirements.md`; `DATABASE.md` §22; `API.md` API-C4/§13.

### Admin restrictions (non-goals)

#### `AC-ADMIN-08` (authorization + non-goal — full access ≠ cancellation/refund; no invented endpoints; no harm; no arbitrary writes; no secret leak)
- **Given** admin,
- **When** attempting cancellation, refund, refund dashboard, waitlist, seat-class, capacity change, invented admin aggregate, arbitrary status write, reading `passwordHash`/secrets/full payment payload, or production-destructive op,
- **Then** not available; no changes; **no cancellation; no refund; no `REFUNDED`; no `CANCELLED`; no `WAITLISTED`; no seat-class; no capacity change; no invented `/admin/*`; no arbitrary status writes; no secret/PII leak; explicit transitions only; no `MANUAL_REVIEW` auto-resolution;** admin full access doesn't override hard non-goals or approval gates. 
- **Source:** `requirements.md` §Out of scope; `AGENTS.md` §0/§7/§11; `ARCHITECTURE.md` §15; `USER-JOURNEY.md` §4.5/§7; `API.md` §23.

---

## Cross-cutting acceptance (apply to all 12 features; not separately re-listed per scenario)

1. **Server-side RBAC + scope + ownership** on every request; lowercase roles; exactly one role; no UI-only control; no client-trusted role/identity/status/price. (§2; `AGENTS.md` §7.)
2. **AuthN/Z failures:** 401 unauth; 403 wrong role/unverified; 404 unknown + out-of-scope + other-user; no existence leak; generic login error; no enumeration. (§0.)
3. **Validation:** 400 `VALIDATION_ERROR`; field-level; unknown fields rejected; ObjectId 24-hex; nothing saved; no invented field/rule. (§0.)
4. **Conflict/idempotency:** 409 `SEAT_UNAVAILABLE`/`BOOKING_EXPIRED`/`DUPLICATE_REQUEST`; `MANUAL_REVIEW` not error; atomic claim; no oversell; no duplicate; replay-safe; `providerTxnId` unique; `confirmationEmailSentAt`. (§6/§7/§8.)
5. **State integrity:** explicit conditional transitions only; booking/payment/seat enums; no `CANCELLED`/`REFUNDED`/`WAITLISTED`; no arbitrary writes. (§0.)
6. **Money:** integer minor; no floats; explicit `currency`; `total=fare×seatCount` server-side; fare snapshot; no client amount; no invented price/fare; **A1 PENDING.** (§0/§4.)
7. **Time:** UTC; no server-local; no client-set timestamps; 10-min constant; `expiresAt`; no hold extension; lazy expiry no cron; **A10 PENDING.** (§0/§6.)
8. **Secrets/privacy:** no `passwordHash`, session token, raw verification token, full payment payload, provider secret, PII in responses/logs/email; no stack/internal-ID leak; no PII logging. (§0.)
9. **Rate limiting:** 429 `RATE_LIMITED` pinned; mechanism **AR-2 PENDING**; don't claim exists. (§0.)
10. **CSRF/transport:** SameSite=Lax + Origin; secure HttpOnly cookie; CORS exact; HTTPS; no wildcard; no provider-trust-from-URL. (§0.)
11. **Honest output:** no fake confirmation/ticket; real status; no invented PNR/QR; provider-unavailable no guessing; no false success. (§0.)
12. **No non-goals:** no cancellation; no automatic refunds; no refund dashboard; no waitlist; no seat classes/quotas; no per-person cap; no capacity change; no fare edit by operator; no operator fare access; no operator user-mgmt; no other-operator access; no public admin; no invented admin paths; no `MANUAL_REVIEW` auto-resolution; no invented `MANUAL_REVIEW` outcome; no multi-leg; no real-time; no recurring (A4 pending); no stations; no schedules collection; no seats collection; no `seat_holds`. (§0.)
13. **Capacity:** exactly **100** seats per scheduled departure; unique `number`; embedded; atomic; not editable; **cap-100 binding**; **A5 numbering PENDING.** (§5/§6.)
14. **10-minute hold + `MANUAL_REVIEW`:** **A2 + A3 resolved**; hold-active + seats-held for `CONFIRMED`; `MANUAL_REVIEW` no reassign/no auto-refund/notify; **U5/A* ordering PENDING.** (§6/§7/§8.)

---

## Pending decisions (must confirm before implementation; **nothing here is approved**; existing IDs referenced, not recreated)

Per `AGENTS.md` §0/§3/§11 + `requirements.md` §"Remaining ambiguities" + `design.md` §1 + `USER-JOURNEY.md` §6 + `ARCHITECTURE.md` §0/§14 + `DATABASE.md` §24–25 + `API.md` §21–22. **Only A2 + A3 are resolved.** Proposed defaults in source docs are **NOT approved**. Affected scenarios above carry inline `PENDING` markers.

### Business `A*` (`docs/design.md` §1)

| ID | Decision needed | Status in these criteria |
|---|---|---|
| **A1** | **Currency + money format.** Integer-minor-units + explicit `currency` **confirmed**; **value not.** | **PENDING**; not hardcoded; **BDT + poisha PROPOSED.** Money scenarios assert invariants, not a value. |
| **A4** | **Concrete dated vs recurring schedules.** | **PENDING**; concrete `departure` **PROPOSED**; **no recurrence** in criteria; no recurrence scaffolding. |
| **A5** | **Seat numbering format.** **Cap-100 binding; unique specific seats.** | **PENDING**; **1–100 PROPOSED**; range/scheme not asserted as approved. |
| **A6** | **Passenger fields per seat.** | **PENDING**; **one `passengerName`, no age/gender/ID PROPOSED**; nothing extra added; `users.fullName` separate. |
| **A7** | **One operator per train?** | **PENDING**; `operatorId` nullable **PROPOSED**; no multi-operator. |
| **A8** | **"Manage seat availability" meaning.** | **PENDING**; **block/unblock unsold PROPOSED**; `BLOCKED` + atomic `bookingId=null` baseline; sold can't be blocked; no invented rules. |
| **A9** | **Password reset in scope?** | **PENDING**; **not built**; no `password_reset_tokens`; no reset email. |
| **A10** | **Timezone for departures.** | **PENDING**; **UTC storage confirmed**; display/search + travel-date boundary **pending**; **Asia/Dhaka PROPOSED.** |
| **A11** | **First admin creation.** | **PENDING**; seed/env **PROPOSED**; **no public admin signup.** |
| **A12** | **Operator manifest / passenger names.** | **PENDING**; read-only own-departure manifest **PROPOSED**; no fare; no extra PII. |
| **A13** | **Departure cancellation** (≠ ticket cancellation; ticket cancellation is hard non-goal). | **PENDING**; **not built**; no `departure.status`; no `CANCELLED`. |
| **A2** | 10-minute hold. | **RESOLVED.** |
| **A3** | Paid-after-expiry → `MANUAL_REVIEW`. | **RESOLVED.** |

### Journey `U*` (`docs/USER-JOURNEY.md` §6)

| ID | Decision needed | Status |
|---|---|---|
| **U1** | Digital ticket format + **booking reference** (raw id vs human-readable vs PDF/QR). | **PENDING**; `_id` ObjectId; **no invented PNR/QR**; no fake ticket. (`AR-7`.) |
| **U2** | May a **booked departure** be edited/deleted? | **PENDING**; `ARCHITECTURE.md` §8 current instruction + `AR-8` safe proposal (refuse `departureAt`/`routeId` once booked; no deletion); no cancellation; contradiction `API-C1`. |
| **U3** | Exact **operator CRUD** on schedules. | **PENDING**; baseline own + admin; nothing invented. |
| **U4** | Admin **creates** operators vs **promotes** users. | **PENDING**; `PATCH /users/:id/role` + `POST /trains/:id/operator`; no admin-create pinned. |
| **U5** | **`MANUAL_REVIEW` admin resolution** (contact, manual refund outside app, mark resolved). | **PENDING**; no transitions out; no `resolved*`; no endpoint; no in-app refund/cancel; manual refund outside app. |
| **U6** | **Search matching + filtering** rules. | **PENDING**; exact/partial, case, `routeId` vs origin/destination, date required, list filtering; no nearby-date invention. |
| **U7** | **Booking-history** status coverage. | **PENDING**; **show-all-labelled PROPOSED**; `status` filter not pinned. |
| **U8** | **Post-payment landing page.** | **PENDING**; `/success` redirect target not pinned. |
| (`USER-JOURNEY.md` §4.2) | **Removing the last admin.** | **PENDING**; no rule; must decide; not asserted. |

### Architecture `AD-*` (`ARCHITECTURE.md` §0) + `AR-*` (§14) — proposals/pending, not business rules

- **AD-1…AD-15** (monorepo/REST; db sessions; embedded seats; atomic claim no-txn; fare snapshot; provider interface; idempotent payment + unique `providerTxnId`; email-after-commit `confirmationEmailSentAt`; Zod+Mongoose; error envelope; domains; lazy expiry no cron; `autoIndex` off + `syncIndexes`; `bcryptjs`): **proposals needing sign-off**; criteria pin only approved invariants. 
- **AR-1** domains/CORS/cookie; **AR-2** rate-limit mechanism (**429 pinned; don't claim exists**); **AR-3** Atlas; **AR-4** session + token lifetimes (7d/24h **PROPOSED**; TTL approximate + code checks); **AR-5** hashing (`bcryptjs` vs Argon2id; cost-12 proposed); **AR-6** email retry; **AR-7** booking reference; **AR-8** departure edits; **all PENDING.** 
- **CSRF/cookie exact config** + cookie name; **provider signing/mapping**; **provider-side ids**; **`tran_id` vs `providerTxnId` scope**; **payment-level vocabulary**; **`PENDING` vs `INITIATED` display**; **`verifiedAt`/`paidAt`**; **`attemptNumber`**; **`paymentRedirectUrl` name**; **`FARE_NOT_SET`/`DUPLICATE_*` names**; **`meta` shape**; **idempotency-key**; **`MANUAL_REVIEW` notification field**; **`PAYMENT_FAILED` ordering**; **resend-confirmation path**: **NOT PINNED.**

### Contradictions (reported, **not** silently resolved; cross-ref `docs/DATABASE.md` §24, `docs/API.md` §22, `ARCHITECTURE.md` §1)

- **Role casing:** `USER-JOURNEY.md` `OPERATOR`/`ADMIN`/`Passenger`/`Operator`/`Admin` vs binding lowercase `passenger`/`operator`/`admin`. **lowercase wins.** (`C-2`/`API-C5`.) Journey §3.1/§4.1 prose `role is OPERATOR/ADMIN` reconciled to lowercase. 
- **Module naming:** task "**Route and Station Management**" + "**Schedule Management**" + "**Seats**" vs approved **`routes`, not `stations`; `departures`, not `schedules`; embedded `seats`, no `seats` collection.** (`C-1`/`API-C6`.) No stations/schedules/seats collections invented. 
- **`PAYMENT_FAILED` target + naming + mapping:** `design.md`§3 step9 + `ARCHITECTURE.md`§9 rule6 "mark `PAYMENT_FAILED`" (entity unnamed); journey **booking** `PAYMENT_FAILED`; payment `INITIATED`/`PAID`; **booking + payment `PAYMENT_FAILED` both modeled; exact provider mapping + co-occurrence PENDING**; admin `PENDING`/`INITIATED` display wording. (`C-5`/`API-C2`.) No `REFUNDED`. 
- **`MANUAL_REVIEW` trigger phrasing:** `requirements.md`#10/`AGENTS.md` "paid after expiry **and** seat unavailable" vs `design.md`/`ARCHITECTURE.md` "already `EXPIRED` **or** seats released/no longer held"; **hold-active + seats-held**; lazy expiry first; **precedence vs `PAYMENT_FAILED` NOT PINNED**; no invented rule. (`C-6`/`API-C3`.) `MANUAL_REVIEW` not payment status; payment `PAID`. 
- **`MANUAL_REVIEW` resolution:** `U5`; no cancellation/refund in app; manual refund outside; no transitions/endpoint/fields pinned. (`API-C4`.) 
- **`PAYMENT_FAILED` vs `EXPIRED` ordering** + `MANUAL_REVIEW` vs verified-failure ordering: **not pinned.** 
- **Unverified login:** `requirements.md` mandatory-verify-before-booking **approved**; "unverified may log in, booking blocked" **design proposal, not approved.** (`C-4`.) 
- **Departure edit/delete baseline vs no-edit-after-booking/no-deletion:** `design.md` baseline `PATCH`/`DELETE /departures` vs `ARCHITECTURE.md` §8/AR-8 + journey "Editing a booked departure Blocked" + `U2`. **no silent change; no cancellation; not finalized.** (`API-C1`.) 
- **Rate limiting:** `429 RATE_LIMITED` pinned vs **AR-2** don't-claim-exists; mechanism pending. (`API-C7`.) 
- **Password reset** `design.md` "if A9 approved"; not approved. (`API-C8`.) **Unverified login** above. **`ARCHITECTURE.md` partially-approved + `AD-*`/`AR-*` + `design.md` nothing-approved-until-§1-signed-off + `AGENTS.md` ask-never-guess.** (`C-17`/`API-C9`.) 
- **Storage/history/identifier:** `design.md` §2 historical PostgreSQL/Prisma + separate `Seat` (superseded); **UUID** wording in committed `USER-JOURNEY.md` U1 (+ journey-only edits) vs **MongoDB ObjectId** + embedded seats; `ARCHITECTURE.md` C-3 attributes UUID to `design.md` which contains none; **booking-reference format `U1`/`AR-7` PENDING.** (`C-3`,`C-18`,`API-C3`/ref.) No PNR. 
- **Operator fare read:** `requirements.md`/`USER-JOURNEY.md` no fare access for operator vs `API.md` internal "whether `fare` exposed on operator's own departure not pinned" + public `GET /departures` returning `fare`. **binding approved reading applied: operator no fare access; cannot set; public departure `fare` display is public catalog data; operator `fare` exposure not pinned; cannot set; reported; nothing invented.** 
- **Password hashing** `design.md` Argon2id-or-bcrypt≥12 vs `AD-15`/`AR-5` `bcryptjs` cost-12 proposed; pending. (`C-8`.) 
- **Email module** named but no public email endpoints; `confirmationEmailSentAt`; resend pending. (`API-C10`.) No `notifications`. 
- Nothing silently fixed; **no contradiction resolved as approved**; pending flagged. Full registers in source docs.

---

## Non-goals (explicitly NOT in these acceptance criteria; **not** implemented/scaffolded)

No ticket cancellation; no `CANCELLED`; no automatic refunds; no refund workflows; no refund dashboard; no `REFUNDED`/`REFUND_*`; manual refund only outside app; no waitlist/queueing; no `WAITLISTED`; no seat classes/quotas/fare classes; no per-person/per-booking caps; no capacity change; **max 100 seats fixed**; no loyalty/discounts/promo; no multi-leg; no real-time seat maps; no recurring schedules (**A4 pending**); no `stations` collection; no `schedules` collection; no `seats` collection; no `seat_holds`; no `notifications`/outbox; no `rate_limits` (**AR-2**); no `password_reset_tokens` (**A9**); no `MANUAL_REVIEW` collection/field; no `resolved*`; no `pnr`; no invented PNR/QR; no `CANCELLED`/`REFUNDED` departure status (**A13 pending**); no `departure.status`; no cron for holds; no invented admin endpoints; no invented payment endpoints; no invented email endpoints; no operator fare access; no operator user-mgmt; no operator access to other trains; no public admin registration; no fare editing by operator; no `CANCELLED`/`REFUNDED`/`WAITLISTED`. (`requirements.md`; `AGENTS.md` §0; `ARCHITECTURE.md` §15; `DATABASE.md` §27; `API.md` §23.)

---

## Source conventions honored (from approved docs; no invention)

- **Roles:** `passenger` | `operator` | `admin` (lowercase); one role; server-side. 
- **Booking status:** `PENDING_PAYMENT | CONFIRMED | EXPIRED | PAYMENT_FAILED | MANUAL_REVIEW`. **Payment status:** `INITIATED | PAID | PAYMENT_FAILED`. **Seat status:** `AVAILABLE | BLOCKED` (+`bookingId`; sold derived; no third). 
- **Errors:** `VALIDATION_ERROR`400, `UNAUTHENTICATED`401, `FORBIDDEN`403, `EMAIL_NOT_VERIFIED`403, `NOT_FOUND`404, `SEAT_UNAVAILABLE`409, `BOOKING_EXPIRED`409, `DUPLICATE_REQUEST`409, `RATE_LIMITED`429, `INTERNAL_ERROR`500; `{error:{code,message,details?}}`; `FARE_NOT_SET`/`DUPLICATE_*` names not pinned; `MANUAL_REVIEW` not error. 
- **Money/time:** integer minor + `currency` (**A1**); `amountMinor`,`totalMinor`,`fareSnapshot`,`priceMinor`,`amountMinorPerSeat`; `total=fare×seatCount`; snapshot; UTC; no server-local; 10-min `expiresAt`; `confirmationEmailSentAt`; `providerTxnId`/`tran_id`. 
- **Seats:** exactly **100** embedded; `number`; unique; no class; no `seats` collection; atomic single-doc claim; no read-then-write; no cron; lazy; no TTL on holds. 
- **Schema names (`DATABASE.md`):** `users`,`sessions`,`email_verification_tokens`,`routes`,`fares`,`trains`,`departures`,`bookings`,`payments`; ObjectId; no invented collections; no cancellation/refund/waitlist; no extra passenger fields (A6); no `stations`. 
- **API baseline (`design.md` §4 + `API.md`; `/api`; JSON; session cookie; CSRF; `{data,meta}`; page/limit≤100):** `POST /auth/register`,`POST /auth/verify-email`,`POST /auth/resend-verification`,`POST /auth/login`,`POST /auth/logout`,`GET /auth/me`,(`POST /auth/forgot-password`,`/reset-password` **A9 pending**); `GET /users`,`PATCH /users/:id/role`; `GET/POST/PATCH/DELETE /trains`,`POST /trains/:id/operator`; `GET/POST/PATCH/DELETE /routes`,`PUT /routes/:id/fare`,`GET /routes`; `GET/POST/PATCH/DELETE /departures`,`POST /departures/:id/seats/:seatNumber/block|unblock`,`GET /departures/:id/manifest`,`GET /departures/:id`,`GET /departures`; `POST /bookings`,`GET /bookings`,`GET /bookings/:id`,`POST /bookings/:id/payments`; `POST /payments/sslcommerz/ipn`,`GET /payments/sslcommerz/success`,`GET /payments/sslcommerz/fail`,`GET /payments/sslcommerz/cancel`. No `schedules`/`stations`/`seats`/`cancellations`/`refunds`/`waitlist`/`seat-classes`; no `DELETE /bookings`. *(Pending U2/U3/U4/U5/U6/U7/U8 + exact codes + `paymentRedirectUrl` + `FARE_NOT_SET` + admin paths noted.)*

---

## Verification (documentation-only; no app code)

This is a **documentation-only** acceptance-criteria document. **No application code, no tests written, no `package.json`, no `lint`/`typecheck`/`test`/`build`, no database, no network/payment/email calls, no package installation, no migration, no production action.** Per `AGENTS.md` §10, if a check script is not defined, say so rather than guessing — **nothing was run.**

Consistency was verified by re-reading `AGENTS.md`, `docs/requirements.md`, `docs/USER-JOURNEY.md`, `docs/ARCHITECTURE.md`, `docs/design.md`, `docs/DATABASE.md`, `docs/API.md`, `docs/openapi.yaml`, in source-of-truth order; cross-checking every asserted role, status, seat rule, fare rule, hold rule, payment rule, email rule, error code, endpoint baseline, non-goal, and pending ID against those sources; confirming approved strings match `USER-JOURNEY.md`; confirming no invented business rule, fare, currency value, cancellation, refund, waitlist, seat class, per-person cap, capacity change, PNR/QR, `CANCELLED`/`REFUNDED`/`WAITLISTED`, `MANUAL_REVIEW` transition/endpoint/field, provider-status mapping, rate-limit-existence claim, or admin path; and confirming all pending `A*`/`U*`/`AD-*`/`AR-*`/`C-*` items are reported, not guessed, and **only A2 + A3 are treated as resolved.**

When implementation begins, per `AGENTS.md` §8 these criteria are the source for tests: unit tests for pricing/fare-snapshot, **atomic seat claim + 100-seat cap + no-oversell + concurrency**, booking-state transitions, **payment verification + idempotency/replay + provider-amount/currency/txn checks + `PAYMENT_FAILED` + `MANUAL_REVIEW`**, **authorization/scope/ownership**, **email idempotency**, and lazy-expiry; **no real network/payment/email** (approved fakes/sandbox); deterministic/independent; **no weakening**; nothing here implemented. (No code/test commands exist yet; `AGENTS.md` §10.)

---

## Changed files

- **`docs/ACCEPTANCE-CRITERIA.md`** (this document; **new**) — MVP acceptance criteria in Given-When-Then for all 12 requested features (Authentication; Roles; Train Search; Train Management; Seat Selection; 10-minute Seat Hold; Booking; SSLCommerz Payment; Email; Passenger; Operator; Admin); success/failure/validation/authorization/edge; cross-cutting invariants; **pending decisions report**; **non-goals**; **contradictions**; source citations. No application code; no existing docs modified; no unrelated files touched; no packages; nothing committed.
