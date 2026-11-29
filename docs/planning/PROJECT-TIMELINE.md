# Project Timeline — MVP

Status: **planning document**. No application code; nothing implemented; not a commitment. `EPICS.md`, `TASK-BREAKDOWN.md`, `MILESTONES.md`, `DEPENDENCIES.md`. `AGENTS.md`.

## Assumptions

- **No code exists.** Estimates are engineering hours; task-level total **~833h** (`TASK-BREAKDOWN.md`); **~21 work-weeks single engineer**; **~3–5 weeks with 3–4 parallel contributors + review**, realistic; **not a commitment**; excludes pending-decision resolution, external onboarding, production release, and `AGENTS.md` §11 approvals. 
- **Only A2 + A3 resolved.** Pending `A1,A4–A13`,`U1–U8`,removing-last-admin,`AD-*`,`AR-*`,`C-*`,`API-*`,`FARE_NOT_SET`,`DUPLICATE_*`,`paymentRedirectUrl`,provider-mapping,`providerTxnId`,`PAYMENT_FAILED`,`MANUAL_REVIEW`,`PENDING`-display,admin-paths are **gates**; affected tasks pause; unaffected proceed. Confirm before affected implementation. 
- **Critical path** `DEPENDENCIES.md`. Tests run throughout; critical-path mandatory tests on `SEAT`,`HOLD`,`BOOK`,`PAY`,`RBAC`,`TRAIN-pricing`. `typecheck/lint/test/build` **not defined now** (no `package.json`); `AGENTS.md`§10 say so. 
- **Approval gates `AGENTS.md` §11.** No destructive DB; no production; no external service; no dependency add/remove; no auth/payment provider change; no public API contract change; no bookings/money/customer data; sandbox/dry-run. 
- **No invented.** No cancellation/refund/waitlist/seat-class/capacity/fare-operator; no recurring `A4`; no `stations`/`schedules`/`seats` collections; no `seat_holds`; no `notifications`; no `rate_limits`; no `password_reset_tokens`; no `MANUAL_REVIEW` extras; no PNR/QR; no auto-refund; no `CANCELLED`/`REFUNDED`. 

**Week = 40h.** Calendar suggestions; reorder per `DEPENDENCIES.md`. "Parallel" = after prerequisites. 

---

## Sequenced plan (milestones `MILESTONES.md`)

### Phase M0 — Foundation & approval gates (Week 1–1.5)  `EPIC-00`

1. **Confirm pending** `AD-1,AD-2,AD-3,AD-10,AD-11,AD-12,AD-14,AD-15`,`AR-1,AR-2,AR-4,AR-5,AR-3`,`A11`,`A1`,`U4`. 
2. Scaffold pnpm workspace `apps/web`,`apps/api`,`packages/shared`; TS strict; `.env.example`; no secrets; no package add w/o approval. 
3. Express app + Vercel entry; JSON + urlencoded(IPN); trust proxy. 
4. MongoDB Atlas + Mongoose connect; cached; `autoIndex` off prod; `syncIndexes()` `db:indexes`. 
5. Schemas + enums (`docs/DATABASE.md`); **100 seats**; no extra collections. 
6. **Indexes/unique**; TTL only `sessions`,`email_verification_tokens`. 
7. Zod + Mongoose validation; one error envelope + central middleware. 
8. Security baseline Helmet/CORS/CSRF/Origin/cookie; no PII/secret logs; `AR-2` not claimed. 
9. Shared types; **provider interface** shell (`AD-7`); **Resend** shell (`AD-9`); **hold constant**. 
10. Test scaffolding; `db:seed` (**A11**, no real data). 
**Exit:** `docs/ACCEPTANCE-CRITERIA.md` cross-cutting; `ARCHITECTURE.md`§0/§11; `AGENTS.md`§5–8.

### Phase M1 — Authentication & RBAC (Week 1.5–3.5)  `EPIC-01`,`EPIC-02`

- (Parallel after M0.) 
- **Auth:** register/verify/resend/login/logout/me; hashed; token; no enumeration; rotate; server-issued session; SHA-256; cookie; CSRF; `requireAuth`; `requireVerifiedEmail`; **no `A9`.** 
- **RBAC:** roles; `requireRole`; ownership; operator scope; no escalation; immediate; admin role change; `POST /trains/:id/operator`. 
**Exit:** `AC-AUTH-*`,`AC-ROLE-*`; `docs/design.md`§4; `ARCHITECTURE.md`§5/§6. Pending flagged.

### Phase M2 — Catalog + Train + Fare + Schedule (Week 3.5–5)  `EPIC-04`,`EPIC-05`

- (After M1; parallel with M1 tail.) 
- Routes/trains/fares; admin; operator scope; **no stations**; **no `schedules`**; **one fare/route integer≥1 + `currency`; admin-only; snapshot; no invented price; missing→blocked.** 
- **Departures** concrete `A4`; unique `(trainId,departureAt)`; future; **100 seats**; `U2/AR-8`,`U3`,`A13`,`A4`,`A1`,`A10`,`A7`,`C-1`,`API-C1`,`API-C6` flagged. **no cancellation.** 
**Exit:** `AC-TRAIN-*`,`AC-OPERATOR-05`,`AC-ADMIN-04/05`,`AC-SEARCH-*`. Pricing tests. `docs/API.md`§4/§5; `DATABASE.md`.

### Phase M3 — Search (Week 4.5–5)  `EPIC-03`

- (After M2 catalog; needs seat state from `EPIC-06`/`EPIC-07`.) 
- `GET /routes`,`GET /departures`,`GET /departures/:id`; future; fare + free-seat; lazy; not real-time; recheck; honest empty; **`U6`,`A10`,`A1`,`A5`,`A4`,`API-C6`,`FARE_NOT_SET`.** 
**Exit:** `AC-SEARCH-*`. `docs/design.md`§3/§4.

### Phase M4 — Seats + 10-min Hold + Booking + Passenger (Week 5–7.5)  `EPIC-06`,`EPIC-07`,`EPIC-08`,`EPIC-11`

- (After M1,M2,M3.) 
- Seat map; selection; `A6`; conflict; **block/unblock `A8`**; **atomic claim; `expiresAt=+10min`; no partial; no read-then-write; `SEAT_UNAVAILABLE`; no hold extension; conditional expiry; lazy release; no cron; no TTL-on-holds.** 
- **Booking lifecycle; `total=fare×seatCount`; snapshot; `EMAIL_NOT_VERIFIED`; `PENDING_PAYMENT→CONFIRMED/EXPIRED/PAYMENT_FAILED/MANUAL_REVIEW`,`EXPIRED→MANUAL_REVIEW`; payment `PAID`-first (with `EPIC-10`); no arbitrary; no duplicate; retry pending-only; no cancellation/refund/waitlist/reassign.** 
- Passenger wiring; own history `U7`; no fake `U1`. 
**Exit:** `AC-SEATSEL-*`,`AC-HOLD-*`,`AC-BOOKING-*`,`AC-PASSENGER-*`. **A2 resolved.** **Concurrency + state-transition + idempotency tests mandatory.** 
**Hand off `PENDING_PAYMENT→CONFIRMED` contract to `EPIC-10`.**

### Phase M5 — SSLCommerz Payment (Week 7–8.5)  `EPIC-10`

- (After M4 + M0 + sandbox; with `EPIC-09` for email trigger.) 
- Provider sandbox + replaceable interface (`AD-7`); `Payment(INITIATED)`; unique `tran_id`; server amount+`currency` `A1`; IPN + success/fail/cancel. 
- **Re-verify provider; check status+amount+currency+txn; unknown reject; unverified no-op; no trust URL; no invented signature; `PAID`-first; conditional; idempotent; replay-safe; `PAYMENT_FAILED`+release; `MANUAL_REVIEW` no-reassign/no-auto-refund/notify; no `CANCELLED/REFUNDED`; no raw payloads; no auto-refund; no multi-doc-txn required.** 
- `/fail`,`/cancel` security. retry pending-only. 
**Exit:** `AC-PAY-*`. **A3 resolved.** **Payment verification + idempotency + concurrency + security tests mandatory.** Pending `A1`,`AD-7`,`AD-8`,`API-C2`,`C-5`,ordering,`providerTxnId`,prior-`INITIATED`,`attemptNumber`,`U5`,`U8`,`C-5`.

### Phase M6 — Email (Week 8–9)  `EPIC-09`

- (After M0,M1; with M4/M5 triggers.) 
- Resend backend-only; no public; no `notifications`; no outbox; no cron; verify; resend; `CONFIRMED`; `MANUAL_REVIEW`; `confirmationEmailSentAt`; no rollback; no duplicate; **no `A9`.** 
**Exit:** `AC-EMAIL-*`. Pending `U1`,`A9`,`AR-6`,`AR-2`,`AR-4`,`AD-9`,`API-C10`.

### Phase M7 — Operator & Admin (Week 8.5–10)  `EPIC-12`,`EPIC-13`

- (After M1,M2,M4,M5,M6.) 
- **Operator** own; no fares; no user-mgmt; no other trains; no payments; no capacity; departures `U3/U2/AR-8`; block/unblock `A8`; manifest `A12`; no cancellation. 
- **Admin** full; users/roles; `U4`,`A11`,`A7`,removing-last-admin; routes/trains/fares; departures `U2/AR-8`,`A13`,`A4`,`A8`,`A12`; **monitor bookings+payments; `MANUAL_REVIEW` `U5`; provider honest; `C-5`; `U6/U7`; admin paths NOT PINNED; no `/admin/*`.** no cancellation/refund; no invented; no leaks. 
**Exit:** `AC-OPERATOR-*`,`AC-ADMIN-*`. `docs/USER-JOURNEY.md`§3/§4; `API.md`§11/§12.

### Phase M8 — Hardening, full tests, docs, release-ready (Week 9.5–11)  `EPIC-*`

- **Critical tests** `AGENTS.md`§8: pricing; **100-seat cap; concurrency seat + idempotency payment**; state transitions; payment verification; authorization; email; lazy-expiry; `MANUAL_REVIEW`; no cancellation/refund. No real network/payment; fake provider. Not weaken. 
- `typecheck/lint/test/build` + `db:indexes` when defined (not defined now). 
- **Security/privacy** review; no secret/PII/full-payment; no leaks; no invented. 
- **Docs** `AGENTS.md`§9; `docs/ACCEPTANCE-CRITERIA.md`; ADRs; pending reconciliation; no documenting unimplemented. 
- **`AGENTS.md`§10 report**; **no production deploy; `AGENTS.md`§11; no external; no invented.** 
**Release-ready, not production.**

---

## Critical path (approx)

`M0 → M1 → M2 → (M3) → M4 → M5 → M6 → M7 → M8`, with `EPIC-09` feeding `M5`/`M6`, `EPIC-06`/`EPIC-07` feeding `M3`, and tests running throughout. Critical-path mandatory tests: **seat concurrency**, **booking state transitions**, **payment verification + idempotency**, **authorization**, **pricing/fare snapshot**, **10-min hold + lazy release**, **`MANUAL_REVIEW`**. `DEPENDENCIES.md`. 

**Parallelizable after prerequisites:** `EPIC-09` email shells with `EPIC-01`; `EPIC-04` routes with `EPIC-01`; `EPIC-12`/`EPIC-13` UI shells after `M1`; frontend (Next.js, Tailwind+shadcn) after contracts stable; docs; tests. **Not parallelizable:** `EPIC-00` before all; `EPIC-07`/`EPIC-06` before `EPIC-08`; `EPIC-08` before `EPIC-10`; payment `PAID`-first before `CONFIRMED`. 

---

## Estimate recap

- Per-epic + task-level + total in `TASK-BREAKDOWN.md` (**~833h**); milestones in `MILESTONES.md`; **rough, not commitment; excludes pending/onboarding/release/hardening overlap (M8 includes buffer).** 
- **No invented business.** No cancellation/refund/waitlist/seat-class/capacity/fare-operator; no recurring; no stations/schedules/seats collections; no `seat_holds`; no `notifications`; no `rate_limits`; no `password_reset_tokens`; no `MANUAL_REVIEW` extras; no PNR/QR; no auto-refund; no cron; no `CANCELLED`/`REFUNDED`. 
