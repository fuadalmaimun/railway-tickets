# Epics — MVP

Status: **planning document**. No application code exists; this does not implement anything or approve pending decisions. Documentation only.

## 0. Scope, sources, and rules

**Approved MVP scope.** Simple railway ticket booking: passengers **search** trains by route + travel date, **select specific seats**, create a booking, **pay online**, receive a **confirmation email**; **operators** manage only **assigned** trains (schedules/departures + seat availability); **admin** has full platform access. Deliberately small. (`docs/requirements.md`.)

**Stack (confirmed, `docs/ARCHITECTURE.md` §0).** Next.js + TS frontend; **Node.js + Express + TS** API; **MongoDB Atlas + Mongoose**; Tailwind + shadcn/ui; Vercel; **SSLCommerz** (sandbox first, replaceable provider); **Resend**. `docs/design.md` §4 REST baseline; `docs/DATABASE.md` schema; `docs/API.md` + `docs/openapi.yaml` contract; `docs/ACCEPTANCE-CRITERIA.md` acceptance.

**Source-of-truth order.** `docs/requirements.md` (binding) → `docs/USER-JOURNEY.md` → `docs/ARCHITECTURE.md` → `docs/design.md` §4 + `docs/DATABASE.md` + `docs/API.md`/`openapi.yaml` → `docs/ACCEPTANCE-CRITERIA.md` → `AGENTS.md`.

**Roles.** Exactly **`passenger`**, **`operator`**, **`admin`** (lowercase); one role; **server-side on every request**; operator scope `train.operatorId == caller`; ownership; `requireAuth → requireVerifiedEmail(booking) → requireRole → scope`. (Contradiction `USER-JOURNEY.md` `OPERATOR`/`ADMIN`; lowercase wins.)

**Booking/payment/seat invariants.** Server-only authority; no client price/status/seat/identity; integer minor money + `currency`; `totalMinor = fare × seatCount`; fare snapshotted; no fare → blocked; **booking `PENDING_PAYMENT|CONFIRMED|EXPIRED|PAYMENT_FAILED|MANUAL_REVIEW`**; **payment `INITIATED|PAID|PAYMENT_FAILED`**; seat `AVAILABLE|BLOCKED` + `bookingId`; **100 seats/departure**; **specific seats; sold ≤1; DB-enforced**; **10-min atomic hold; lazy release; no cron**; **paid-after-expiry + seat-unavailable → `MANUAL_REVIEW`; notify; no reassign; no auto-refund**; payment **server re-verified**; idempotent; unique `providerTxnId`. **No cancellation; no automatic refunds; no refund dashboard; no waitlist; no seat classes; no per-person cap; no capacity change.** Only **A2 + A3 resolved**.

**Pending policy.** Do **not** invent/assume. Pending `A*`/`U*`/`AD-*`/`AR-*`/`C-*` are **gates**; tasks touching them are flagged `PENDING-GATE` and must pause for confirmation. (`AGENTS.md` §3/§11; `docs/design.md` §1; `docs/USER-JOURNEY.md` §6; `docs/ARCHITECTURE.md` §14; `docs/DATABASE.md` §24–25; `docs/API.md` §21–22; `docs/ACCEPTANCE-CRITERIA.md`.)

**Change discipline.** Smallest change; no unrelated edits; no invented rules; no new collections/endpoints/roles/states without approval. `AGENTS.md` §11 approval gates; destructive DB / production / external-service actions require approval; sandbox/dry-run first.

**Effort.** Estimates are **engineering effort in person-hours**, not business decisions; **not a commitment**; exclude pending-decision resolution, external provider onboarding, and production release. Details in `TASK-BREAKDOWN.md`; sequencing `PROJECT-TIMELINE.md`; links `DEPENDENCIES.md`; phases `MILESTONES.md`.

### ID convention

- Epic: `EPIC-NN` / `EPIC-SHORT`. Task: `T-<SHORT>-nn`. Milestone: `M<n>`. Story/acceptance refs: `docs/ACCEPTANCE-CRITERIA.md` `AC-*`. API module refs `docs/API.md`. 
- `PENDING-GATE X` = blocked/confirmation-required on pending `X`. `PROPOSED` = documented-but-not-approved default. `NOT PINNED` = approved capability, exact shape unpinned.

---

## Non-goals (hard; restated)

No ticket cancellation; no automatic refunds; no refund dashboard; no `CANCELLED`/`REFUNDED`; manual refund only outside app; no waitlist; no `WAITLISTED`; no seat classes/quotas/fare classes; no per-person/per-booking caps; no capacity change; **max 100 seats fixed**; no fare editing by operator; no operator fare access; no operator user-mgmt; no operator access to other trains; no public admin registration; no loyalty/discounts/promo; no multi-leg; no real-time seat maps; no recurring schedules (**A4 pending**); no `stations` collection; no `schedules` collection; no `seats` collection; no `seat_holds`; no `notifications`/outbox; no `rate_limits` (**AR-2**); no `password_reset_tokens` (**A9**); no `MANUAL_REVIEW` collection/field; no `resolved*`; no invented PNR/QR; no `departure.status`; no departure cancellation (**A13 pending**, not built); no cron; no invented admin/payment/email endpoints; no arbitrary status writes. (`docs/requirements.md`; `AGENTS.md` §0; `docs/ARCHITECTURE.md` §15; `docs/DATABASE.md` §27.)

---

## Epic list

### `EPIC-00` Foundation & approval gates (non-business engineering)

- **Goal.** Stand up confirmed stack + safe baseline so feature epics can build; **no business rules added**; capture pending-decision gates.
- **Scope.** Confirm stack; scaffold `apps/web` + `apps/api` + `packages/shared` (`docs/ARCHITECTURE.md` §13); pnpm workspace; TS strict, no `any`; **monorepo/two-Vercel `AD-1`, REST `AD-2` pending sign-off**; env `.env.example`, no secrets; **MongoDB Atlas + Mongoose** connect (cached promise, `maxPoolSize` small, `bufferCommands:false`, `autoIndex:false` prod + `syncIndexes()`, model-registration guard); schema/enums per `docs/DATABASE.md`; **indexes** (unique etc.); **validation** Zod + Mongoose (`AD-10` pending); **one error envelope + central error middleware** (`AD-11` pending); **auth baseline** session/cookie (`AD-3` pending) server-side RBAC middleware; **provider interface** SSLCommerz (`AD-7` pending); **Resend** wrapper (`AD-9` pending); **rate-limit `AR-2` pending** (don't claim); CSRF Origin + CORS (`AR-1` pending); logging no PII/secrets; **test scaffolding**; `db:indexes`, `db:seed` (**A11 pending**, no invented seed data; no real customer data); docs contradictions tracked.
- **Not business.** No feature behavior, no invented rule, no currency value, no fare, no cancellation/refund/waitlist/seat-class, no extra collection/endpoint. Pending `AD-*`/`AR-*` + `A1..A13`(A2/A3 resolved) + `U1..U8` tracked.
- **Depends on.** Confirmed `docs/ARCHITECTURE.md`; approval of relevant `AD-*`/`AR-*` for adopted parts; pending business **not** required to scaffold but required before feature behavior.
- **Acceptance.** `docs/ACCEPTANCE-CRITERIA.md` cross-cutting; `docs/ARCHITECTURE.md`; `AGENTS.md` §5–8.
- **Estimate.** ~94h. **PENDING-GATE** `AD-1,AD-2,AD-3,AD-10,AD-11,AD-15`, `AR-1,AR-2,AR-4,AR-5`, `A11`, `A1`.

### `EPIC-01` Authentication  (`AC-AUTH`; API module 1)

- **Goal.** Email/password accounts; **mandatory email verification before booking**; hashed passwords; server-issued sessions; login/logout; `/me`; verify + resend; **no public admin registration**; no password reset unless **A9**.
- **Scope.** register unverified `passenger`; verification token (hashed, single-use, expiring; `email_verification_tokens`; raw only in emailed link; `emailVerifiedAt`); resend (rate-limited); login (same generic error; no enumeration; rotate on login; HttpOnly/Secure/SameSite=Lax cookie; SHA-256 token hash; server-issued, not JWT; revocable; lifetime **AR-4 pending**; `AD-3` pending); logout (delete session; clear cookie; no restore); `/me`; **`requireVerifiedEmail` booking-only**; CSRF Origin; password **hashed** (`bcryptjs` cost-12 **PROPOSED** / Argon2id; **AR-5 pending**); no plaintext; **forgot/reset `A9` pending, not built**; **first admin `A11` pending**; **U4 pending**. Verification email via `EPIC-09`.
- **Approved strings** (journey) honored. No invented policy/strength.
- **Depends on.** `EPIC-00`; `EPIC-09` (verification email). 
- **Acceptance.** `AC-AUTH-*`. API `docs/design.md` §4 auth; `docs/API.md` §2.
- **Estimate.** ~75h. **PENDING-GATE** `A9,A11,U4,AR-4,AR-5,AR-2,AD-3,C-4`; `C-2`.

### `EPIC-02` Roles & Authorization  (`AC-ROLE`; cross-cutting; API role checks)

- **Goal.** Enforce exactly 3 roles + scope + ownership server-side on every request; no escalation; honest 401/403/404.
- **Scope.** lowercase roles; one role; self-register=`passenger`; role read live; no client-trusted role; no arbitrary writes; `requireRole`; operator scope `train.operatorId==caller`; out-of-scope→404; wrong role→403; unauth→401; passenger own-only (404 others); **operator no fares / no user mgmt / no other trains / no payments / no capacity**; **admin full, no cancellation/refund**; role change effective immediately; **operator provisioning `U4`, `A7`, first admin `A11`, removing-last-admin pending**; no invented admin endpoints. **Contradiction `C-2`/`API-C5`** reported.
- **Depends on.** `EPIC-00`, `EPIC-01`.
- **Acceptance.** `AC-ROLE-*`. `docs/ARCHITECTURE.md` §5/§6; `docs/requirements.md` §Roles.
- **Estimate.** ~46h. **PENDING-GATE** `U4,A7,A11`,removing-last-admin,`A12`,`AD-*`,`AR-*`,`C-2`.

### `EPIC-03` Train Search  (`AC-SEARCH`; API module 6 + catalog reads)

- **Goal.** Find trains by route + travel date; public read; future; fare + free-seat count; honest empty; no invented matching.
- **Scope.** `GET /api/routes` public active (`?origin=&destination=`; `U6`); `GET /api/departures?routeId=&date=` public; only **future**; invalid past rejected; `train`,`route`,`departureAt`,`fare`,`freeSeatCount`,`totalSeats=100`; **lazy expiry first**; not real-time; recheck at booking; missing fare → "Fare not set" + blocked; no nearby-date invention; no `stations`/`schedules`/`seats` collection; **`U6` matching + filtering pending**; **A10 timezone pending** (UTC stored; Asia/Dhaka PROPOSED); **A1 currency pending**; **A5 pending**; no waitlist; pagination ≤100. **module-name `API-C6`** reported.
- **Depends on.** `EPIC-00`, `EPIC-02`, `EPIC-04` (routes/fare/departures data), `EPIC-05` (schedules), `EPIC-06` (seat state), `EPIC-09`?no. 
- **Acceptance.** `AC-SEARCH-*`. `docs/design.md` §3/§4; `docs/API.md` §6/§7; `docs/ARCHITECTURE.md` §8.
- **Estimate.** ~41h. **PENDING-GATE** `U6,A10,A1,A5,A4`,`API-C6`,`FARE_NOT_SET` name.

### `EPIC-04` Train Management  (`AC-TRAIN`; API modules 3 + 4 + fare; schedule in `EPIC-05`)

- **Goal.** Admin manage **trains** + **routes** + **fares**; operator own scope; no invented fields.
- **Scope.** `trains` unique `code`, `name`, `operatorId` nullable (`A7` pending; only `role=operator`; admin assigns `POST /trains/:id/operator`, `U4` pending); no capacity/fare/status/seat-class; duplicate code rejected; operator read-own; operator create/edit/delete **`U3` pending**; admin full; **no operator fare access**; routes `(origin,destination,active)`, unique, no fare, **no `stations`** (`C-1`/`API-C6`); **one fare per route** `PUT /routes/:id/fare`, integer ≥1 no floats, `currency` (**A1 pending**), admin-only, applies **new** only, snapshot, no fare history, no invented price, missing→blocked; `GET/POST/PATCH/DELETE` baseline; **DELETE-with-dependents not invented**; **no `schedules` collection**; **no recurring `A4`**. 
- **Depends on.** `EPIC-00`, `EPIC-01`, `EPIC-02`.
- **Acceptance.** `AC-TRAIN-*`. `docs/design.md` §4; `docs/API.md` §4/§5; `docs/DATABASE.md`.
- **Estimate.** ~64h. **PENDING-GATE** `U3,U4,A7,A4,A1,A10`,`C-1`,`API-C6`,DELETE-with-dependents.

### `EPIC-05` Schedule / Departure Management  (`AC-TRAIN-10/11`,`AC-OPERATOR-05`,`AC-ADMIN-05`; API module 5)

- **Goal.** Manage concrete dated **departures**; operator own + admin; seat structure; no cancellation.
- **Scope.** `departures` `{trainId,routeId,departureAt UTC, seats[100], createdAt,updatedAt}`; concrete dated (**A4 pending**; concrete PROPOSED); only **future** listed/bookable; unique `(trainId,departureAt)` → 409; **exactly 100 embedded seats** created (`number`,`AVAILABLE`,`bookingId=null`); no capacity/fare/status; **`GET/POST/PATCH/DELETE` baseline; `U3` exact CRUD pending**; **operator own + admin**; **editing/deleting booked departure `U2`/`AR-8` pending** — **until decided refuse `departureAt`/`routeId` change once any booking + no deletion; no silent change; no cancellation**; contradiction `API-C1` reported; no `schedules` collection; **no `CANCELLED`; `A13` pending not built**; no recurrence. `docs/ARCHITECTURE.md` §8.
- **Depends on.** `EPIC-00`,`EPIC-02`,`EPIC-04`.
- **Acceptance.** `AC-TRAIN-10/11`,`AC-OPERATOR-05`,`AC-ADMIN-05`. `docs/USER-JOURNEY.md` §3.3/§4.4; `docs/API.md` §5.
- **Estimate.** ~40h. **PENDING-GATE** `U2,U3,AR-8,A4,A10,A13`,`API-C1`.

### `EPIC-06` Seat Selection & Seat Availability  (`AC-SEATSEL`; API modules 7 + 8 seats)

- **Goal.** Show accurate seat map; passenger picks ≥1 specific available seat; no class; no oversell; server rechecks; blocked/sold not selectable.
- **Scope.** embedded `seats[100]`; `number` unique (**A5 pending**; 1–100 PROPOSED; cap-100 binding); `AVAILABLE|BLOCKED`; `bookingId`; free = `AVAILABLE && bookingId==null` after lazy expiry; sold derived; no third storage; display avail/sold/blocked; **no passenger names public**; no per-person cap; no seat class; total server fare; **`A6` per-seat fields pending** (one `passengerName` PROPOSED); conflict + refresh; stale-map safe; `SEAT_UNAVAILABLE` 409; **operator block/unblock unsold atomic `bookingId==null`, sold can't be blocked, `A8` pending**; no capacity change. 
- **Depends on.** `EPIC-00`,`EPIC-05`,`EPIC-02`.
- **Acceptance.** `AC-SEATSEL-*`. `docs/ARCHITECTURE.md` §8; `docs/DATABASE.md` §11.
- **Estimate.** ~43h. **PENDING-GATE** `A5,A6,A8,U3`,`A1`.

### `EPIC-07` 10-minute Seat Hold  (`AC-HOLD`; **A2 resolved**; cross-cutting in Booking/Payment)

- **Goal.** Atomic reservation at booking creation; **10 minutes**; lazy release; no cron; no oversell; safe ordering.
- **Scope.** `expiresAt = createdAt + 10min` UTC server-set; active while `PENDING_PAYMENT && expiresAt>now && seats held`; **one `findOneAndUpdate`**; filter no requested seat blocked/held; `arrayFilters`; all-or-nothing; no read-then-write; claim fail → remove pending → `409 SEAT_UNAVAILABLE`; no partial; no hold extension (not by payment retry); no per-seat timer; no `seat_holds`; **conditional expire `PENDING_PAYMENT→EXPIRED` can't race `CONFIRMED`**; release clear `bookingId`, idempotent; **lazy before availability read/claim/payment confirm** + `GET /bookings/:id` + `POST /bookings/:id/payments` + payment callbacks; **no cron; no TTL on bookings/seats**; TTL only `sessions`,`email_verification_tokens`; no multi-doc txn required; **payment `PAID` first; loser→`MANUAL_REVIEW`**; **ordering vs `PAYMENT_FAILED` pending**; 10-min constant read from approved config. 
- **Depends on.** `EPIC-00`,`EPIC-05`,`EPIC-06`.
- **Acceptance.** `AC-HOLD-*`,`AC-BOOKING-*`,`AC-PAY-*`. `docs/requirements.md` finalized #9; `docs/ARCHITECTURE.md` §8; `docs/DATABASE.md` §16–18.
- **Estimate.** ~66h. **A2 RESOLVED**; **PENDING-GATE** `PAYMENT_FAILED`-vs-`EXPIRED`,`MANUAL_REVIEW`-vs-failure ordering,`AR-*`. **Concurrency tests mandatory.**

### `EPIC-08` Booking  (`AC-BOOKING`; API module 8)

- **Goal.** Verified `passenger` creates one booking : one departure : ≥1 seat; server total; fare snapshot; correct lifecycle; no cancellation/refund; own history.
- **Scope.** `POST /api/bookings {departureId, seats:[{seatNumber,passengerName}]}`; `requireAuth+requireVerifiedEmail+passenger`; `EMAIL_NOT_VERIFIED` 403; lazy expiry; load dept+route+fare; no fare→blocked; future/bookable; recompute `totalMinor=fare×seatCount`; insert `PENDING_PAYMENT` `expiresAt+10min`; fare snapshot immutable; seat lines immutable (`A6` pending); atomic claim; claim fail→remove→409; `payments` `INITIATED`; return pending + redirect (`paymentRedirectUrl` **not pinned**); no client price/status/identity; unknown fields rejected; **`PENDING_PAYMENT|CONFIRMED|EXPIRED|PAYMENT_FAILED|MANUAL_REVIEW`** explicit conditional only; transitions per `docs/ACCEPTANCE-CRITERIA.md`; **`MANUAL_REVIEW` (A3 resolved)**; **`PAYMENT_FAILED` ordering pending**; own history newest first (`U7` pending); `GET /bookings`,`GET /bookings/:id` own+admin; `POST /bookings/:id/payments` retry **pending only** (`handling prior `INITIATED` pending; no `attemptNumber`**); **no cancellation; no refund; no waitlist; no reassignment**; booking reference `U1`/`AR-7` pending (no PNR); 404 others; **no arbitrary status writes**. 
- **Depends on.** `EPIC-06`,`EPIC-07`,`EPIC-09`,`EPIC-04`,`EPIC-01`,`EPIC-02`.
- **Acceptance.** `AC-BOOKING-*`. `docs/requirements.md` Booking rules; `docs/design.md` §3/§4; `docs/API.md` §9/§14; `docs/DATABASE.md` §12.
- **Estimate.** ~92h. **PENDING-GATE** `A5,A6,U1,U5,U7,AR-7`,`PAYMENT_FAILED` ordering,prior-`INITIATED`,`paymentRedirectUrl`. **Concurrency + state-transition tests mandatory.**

### `EPIC-09` Email  (`AC-EMAIL`; API module 10)

- **Goal.** Resend transactional email; verification + confirmation + `MANUAL_REVIEW` notice; backend-only; no rollback; idempotent; no invented triggers.
- **Scope.** **Resend backend-only; no public email endpoints; no `notifications`; no outbox; no cron**; after DB commit; awaited; short timeout; triggers: **registration verify; resend verify; booking `CONFIRMED`; `MANUAL_REVIEW` review notice**; verification token hashed single-use (`AR-4` pending; 24h PROPOSED); resend rate-limited (`AR-2`); confirmation content (booking id/status/train/route/departure/seats/names/`totalMinor`+`currency`); `confirmationEmailSentAt` only after success; repeated IPN no resend; **email failure doesn't roll back account/`CONFIRMED`; resend option**; **`MANUAL_REVIEW` no `confirmationEmailSentAt`; no pinned field**; **resend-confirmation endpoint pending; `AR-6` retry pending**; **no `A9` reset email**; no passwords/tokens/payment in email; SPF/DKIM + no-reply operational. 
- **Depends on.** `EPIC-00`,`EPIC-01`,`EPIC-08`,`EPIC-10`(payment `CONFIRMED` trigger).
- **Acceptance.** `AC-EMAIL-*`. `docs/ARCHITECTURE.md` §10; `docs/USER-JOURNEY.md` §1.1/1.2/2.6; `docs/DATABASE.md`.
- **Estimate.** ~40h. **PENDING-GATE** `U1`,`A9`,`AR-6`,`AR-2`,`AR-4`,`AD-9`,`MANUAL_REVIEW` notif field,resend-confirmation path,`API-C10`. 

### `EPIC-10` SSLCommerz Payment  (`AC-PAY`; API module 9; **A1/A3/A2 interplay**)

- **Goal.** Verified payment; `INITIATED→PAID|PAYMENT_FAILED`; server-only; idempotent; replay-safe; safe `MANUAL_REVIEW`; no cancellation/refund; provider replaceable.
- **Scope.** **SSLCommerz sandbox first; replaceable provider interface** (`AD-7` pending); `provider=sslcommerz`; **server-computed amount; currency; integer minor; `amountMinor==totalMinor`; currency match; `currency` `A1` pending**; `payments` separate N:1; no `booking.paymentId`; `Payment(INITIATED)`; unique `tran_id`/`providerTxnId`; `providerTxnId` scope pending; no raw payloads/card/secrets; **no invented signature**; callbacks `POST /payments/sslcommerz/ipn` (form-urlencoded) + `GET .../success`,`/fail`,`/cancel` public verify-first; **never confirm from client/URL/IPN; re-verify provider; check status+amount+currency+txn; unknown `tran_id` reject; unverified failure no-op**; **payment `PAID` first then conditional `PENDING_PAYMENT→CONFIRMED`; loser→`MANUAL_REVIEW`; repeated no-op**; verified failure → `PAYMENT_FAILED` + release; **no `PENDING` payment stored; admin `PENDING`/`INITIATED` display wording `C-5`; `PAYMENT_FAILED` target naming `API-C2`; provider mapping pending; ordering pending**; **`MANUAL_REVIEW` + `PAID`; no auto-refund; no reassign; `U5` pending**; retry pending-only; `/fail`,`/cancel` owner-or-verify; **no `CANCELLED`; no `REFUNDED`; no cancellation; no auto-refund; no refund dashboard; no multi-doc txn required**; **no standalone `POST /payments`.** 
- **Depends on.** `EPIC-08`,`EPIC-07`,`EPIC-00`,`EPIC-09` (confirmation/review email), provider sandbox onboarding. 
- **Acceptance.** `AC-PAY-*`. `docs/requirements.md` #4/finalized #4/#10; `docs/ARCHITECTURE.md` §9; `docs/design.md` §3/§4; `docs/DATABASE.md` §13/§20–22; `AGENTS.md` §7. **A2/A3 resolved.**
- **Estimate.** ~94h. **PENDING-GATE** `A1`,`AD-7`,`AD-8`,provider-mapping,`API-C2`,`C-5`,ordering,`providerTxnId` scope,prior-`INITIATED`,`attemptNumber`,`U5`,`AR-*`. **Idempotency + concurrency + security tests mandatory.**

### `EPIC-11` Passenger  (`AC-PASSENGER`; role `passenger`; journey §1/§2)

- **Goal.** Passenger-specific flows + restrictions on top of shared epics; own bookings; honest states; no admin/operator; no cancel/refund.
- **Scope.** register/verify/login; **verified before booking**; search; seat map; select; per-seat info (`A6` pending); pay; confirmation + email; **own** bookings history newest-first (`U7` pending); real status; no fake ticket (`U1` pending); `MANUAL_REVIEW`/`PAYMENT_FAILED`/`EXPIRED` shown; no operator/admin (403); no cross-user (404); no fare/capacity control; no client price; no cancel/refund; no waitlist; no seat class; no per-person cap. 
- **Depends on.** `EPIC-01`,`EPIC-02`,`EPIC-03`,`EPIC-06`,`EPIC-08`,`EPIC-09`,`EPIC-10`.
- **Acceptance.** `AC-PASSENGER-*`. `docs/USER-JOURNEY.md` §1/§2; `docs/requirements.md` §Roles.
- **Estimate.** ~30h. **PENDING-GATE** `A1,A5,A6,A9,A10,U1,U6,U7,U8,C-4`. 

### `EPIC-12` Operator  (`AC-OPERATOR`; API module 11; journey §3)

- **Goal.** Operator-scoped management; own trains only; no fares/users/other trains; no cancellation; no payments.
- **Scope.** login `operator`; dashboard **no invented aggregate**; view own assigned; **no trains→empty**; out-of-scope→404; admin-only→403; **manage own departures** (`U3` pending; baseline own+admin); **block/unblock unsold atomic** (`A8` pending); sold can't be blocked; no capacity; no fare read/set; no user mgmt; no payments; **operator manifest own departures read-only `A12` pending**; no cancellation; no `CANCELLED`; `A13` pending; `U2/AR-8` pending; `U4/A7` pending; **role `OPERATOR` contradiction `C-2`** reported. 
- **Depends on.** `EPIC-01`,`EPIC-02`,`EPIC-04`,`EPIC-05`,`EPIC-06`,`EPIC-02`.
- **Acceptance.** `AC-OPERATOR-*`. `docs/USER-JOURNEY.md` §3; `docs/requirements.md` §Roles/finalized #8; `docs/ARCHITECTURE.md` §5/§6/§8.
- **Estimate.** ~52h. **PENDING-GATE** `U3,U2,AR-8,U4,A7,A8,A12,A13`,`C-2`,`API-C1`. 

### `EPIC-13` Admin  (`AC-ADMIN`; API module 12; journey §4)

- **Goal.** Admin full platform; users/roles; operator assignment; routes/trains/fares; departures; seat block; monitoring; no cancellation/refund; no invented endpoints.
- **Scope.** login `admin`; dashboard **no invented aggregate**; `GET /users` + `PATCH /users/:id/role` (enum; effective immediate; invalid rejected; `passwordHash` never returned); operator assignment; **operator provisioning `U4`**; **first admin `A11` no public**; **`A7`**; **removing-last-admin pending**; routes/trains/fares full (`EPIC-04`); departures full (`EPIC-05`; `U2/AR-8`,`A13`,`A4`,`A8`,`A12` pending); **monitor bookings + payments**; `MANUAL_REVIEW` flagged; provider-unavailable no guessing; `PENDING`/`INITIATED`/`PAID` display wording; **`U5` `MANUAL_REVIEW` resolution pending; no in-app refund/cancel; manual outside; no `resolved*`; no endpoint**; **`U6/U7` filtering/status pending; exact admin paths NOT PINNED; no `/admin/*` invented**; no arbitrary writes; no secret/PII leak; no cancellation; no refund. 
- **Depends on.** `EPIC-01`,`EPIC-02`,`EPIC-04`,`EPIC-05`,`EPIC-06`,`EPIC-08`,`EPIC-10`. 
- **Acceptance.** `AC-ADMIN-*`. `docs/USER-JOURNEY.md` §4; `docs/requirements.md` §Roles; `docs/ARCHITECTURE.md` §6; `docs/design.md` §4; `docs/API.md` §12/§13.
- **Estimate.** ~56h. **PENDING-GATE** `U4,A11,A7`,removing-last-admin,`U5,U6,U7,U2,AR-8,A13,A8,A12,A1,A10`,admin paths,`C-5`. 

---

## Consistency & pending summary

- **Ordering baseline.** `EPIC-00 → EPIC-01/02 → EPIC-04/05 → EPIC-06 → EPIC-07 → EPIC-08 → EPIC-10 → EPIC-09`, with `EPIC-03` after catalog, `EPIC-11/12/13` composed after shared epics. Full `DEPENDENCIES.md`; `PROJECT-TIMELINE.md`. 
- **Pending not blocking docs but blocking implementation.** `A1,A4–A13`(A2/A3 resolved), `U1–U8`, removing-last-admin, `AD-1…AD-15`, `AR-1…AR-8`, `C-*`, `API-C*`, `FARE_NOT_SET`/`DUPLICATE_*`, `paymentRedirectUrl`, `PAYMENT_FAILED` naming/ordering, `providerTxnId`, provider-mapping, `MANUAL_REVIEW` notif/resolution, `PENDING`-display, admin paths. 
- **No invented business.** No new roles/states/collections/endpoints; no cancellation/refund/waitlist/seat-class/capacity/fare-operator; no cron; no real-time; no PNR/QR. 
- **Cross-refs.** `docs/ACCEPTANCE-CRITERIA.md`, `docs/API.md`, `docs/openapi.yaml`, `docs/DATABASE.md`, `docs/design.md`, `docs/ARCHITECTURE.md`, `docs/requirements.md`, `docs/USER-JOURNEY.md`, `AGENTS.md`. 
