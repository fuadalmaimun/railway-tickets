# Step-by-step prompts — design railway-ticket-express

**Documentation-only prompt pack.** No application code; no packages; no unrelated files; no invented business rules. Use one step at a time in OpenCode. Do not implement unless a separate, explicit implementation task is approved. If a step conflicts with `AGENTS.md`, approved docs, pending items, or contradictions, **stop and ask**.

---

## 0. Global rules for every step

Apply to every prompt below. Read first per `AGENTS.md`; if `AGENTS.md` conflicts with project docs, stop and ask.

### Source-of-truth ordering

1. `docs/requirements.md` — approved scope; binding.  
2. `docs/USER-JOURNEY.md` — role journeys; states; pending `U*`.  
3. `docs/ARCHITECTURE.md` — confirmed stack + design; `AD-*` proposals; `AR-*` pending.  
4. `docs/design.md` §4 REST baseline + `docs/DATABASE.md` + `docs/API.md`/`docs/openapi.yaml`. `docs/design.md` §2 storage + §5 deployment are superseded by `ARCHITECTURE.md`.  
5. `docs/ACCEPTANCE-CRITERIA.md`.  
`AGENTS.md` governs how. Companions `docs/planning/*` are planning only; no new rules; no commitments.

### Confirmed stack / architecture

- Next.js + TypeScript; Express + TypeScript; MongoDB Atlas + Mongoose; Tailwind CSS + shadcn/ui; Vercel-oriented; SSLCommerz sandbox first behind a replaceable provider; Resend.  
- No PostgreSQL/Prisma; no separate `stations`; no `schedules` collection; no separate `seats` collection.  
- `ARCHITECTURE.md` `AD-1…AD-15` + `AR-1…AR-8` are proposals/pending, not approved. Monorepo/scripts/folder structure is proposed, not scaffolded.  
- Current repo has **no application code**; nothing to run; no `package.json`; no `lint`/`typecheck`/`test`/`build`/`db:*`; no commands invented.

### Binding scope / invariants

- Roles exactly `passenger`, `operator`, `admin`, lowercase; one role; server-side on every request; no client-trusted identity/role; operator own-train only; **no operator fare access**; no user management for operator; no other trains; admin full; **no public admin registration**.  
- Email/password; mandatory email verification before booking; server-issued sessions; no secrets/PII/full-payment leakage.  
- Server-only authority; recompute fare + availability; no client price/status/seat/identity/payment trust; integer minor-unit money; explicit `currency`; `totalMinor = fare × seatCount`; fare snapshot; no fare → blocked; no invented price; **A1 pending**.  
- **Max 100 seats per scheduled departure; fixed; no capacity change; no seat classes/quotas; no per-person/per-booking cap.** Specific seats; a seat sold at most once per departure; DB-enforced; no overselling; no read-then-write.  
- Seats embedded exactly 100 in `departures`; `number` unique; `AVAILABLE|BLOCKED`; `bookingId` null→held/sold; free = `AVAILABLE && bookingId == null` after lazy expiry; sold derived; no third status; no seat class. **A5 pending.**  
- **10-minute atomic seat hold; `expiresAt = createdAt + 10min`; lazy release; no cron; no TTL on holds; no hold extension approved.** **A2 resolved.**  
- Booking `PENDING_PAYMENT|CONFIRMED|EXPIRED|PAYMENT_FAILED|MANUAL_REVIEW`. Payment `INITIATED|PAID|PAYMENT_FAILED`. Explicit conditional transitions; no arbitrary writes; no `CANCELLED`/`REFUNDED`/`WAITLISTED`.  
- Paid-after-expiry + seat-unavailable → **`MANUAL_REVIEW`; notify; no reassign; no auto-refund; no auto-confirm; payment `PAID` + booking `MANUAL_REVIEW`.** **A3 resolved.**  
- SSLCommerz sandbox first; server-side verify status + amount + currency + txn; `PAID`-first + conditional confirm; idempotent; replay-safe; unique `providerTxnId`; no raw payloads; no invented signature; IPN + `/success`,`/fail`,`/cancel` verify-first; unverified no-op; `/fail`,`/cancel` owner-or-verify.  
- Resend backend-only; verification + confirmation + `MANUAL_REVIEW`; after commit; `confirmationEmailSentAt` once; no rollback; no duplicate; no public email endpoints; no `notifications`/outbox; no reset unless **A9** approved; no `MANUAL_REVIEW` notif field pinned.  
- UTC; explicit timezone; no server-local time; no invented travel-date rules. **A10 pending.**  
- Validate external input; safe error envelope; no stack/Mongo/internal ID leaks; no non-goals; no invented collections/fields/endpoints/rules.

### Hard non-goals (do not implement/scaffold/hook)

No ticket cancellation; no automatic refunds; no refund workflows/dashboard; no `CANCELLED`/`REFUNDED`; no waitlist/queueing/`WAITLISTED`; no seat classes/quotas/fare classes; no per-person/per-booking caps; no capacity change; no loyalty/discounts/promo; no multi-leg; no real-time seat maps; no mobile/offline; no operator fare editing/access; no operator user management; no public admin registration; no invented `MANUAL_REVIEW` resolution; no cron for holds.

### Pending register — confirm before affected work

**Only A2 + A3 resolved.** `docs/design.md` §1 `A1,A4–A13`; `docs/USER-JOURNEY.md` §6 `U1–U8`; removing last admin; `ARCHITECTURE.md` `AD-*`/`AR-*`; `DATABASE.md` §24–25; `API.md` §21–22; `ACCEPTANCE-CRITERIA.md` pending; `AGENTS.md` §11 approval gates. 

Notably pending: **A1** currency/money value; **A4** recurring; **A5** seat numbering; **A6** per-seat fields; **A7** one operator; **A8** block/unblock unsold; **A9** password reset; **A10** timezone; **A11** first admin; **A12** manifest names; **A13** departure cancellation; **U1** ticket/booking ref; **U2** edit/delete booked departure + `AR-8`; **U3** operator CRUD; **U4** operator create vs promote; **U5** `MANUAL_REVIEW` resolution; **U6** search matching/filter; **U7** history coverage; **U8** post-payment landing; `FARE_NOT_SET`/`DUPLICATE_*` names; `paymentRedirectUrl`; provider mapping; `providerTxnId`; `PAYMENT_FAILED` target/order; `MANUAL_REVIEW` order; `PENDING` vs `INITIATED`; CSRF/cookie exactness; `AR-1..AR-8`; `AD-1..AD-15`. Report contradictions; don't silently resolve. 

### Output rules for every step

- No application code; no dependency adds/removes; no file changes unless this step explicitly says to write a doc; no unrelated edits.  
- No invented domain rules, fares, currency value, cancellation/refund/waitlist/seat-class/capacity rules, admin/email/payment endpoints, `MANUAL_REVIEW` resolution, provider mapping, ticket format.  
- Mark **confirmed / proposed / pending / contradiction / non-goal**. Stop and ask on any unresolved point affecting output.  
- Prefer smallest change; references over duplication; existing names/enums; no extra collections; no secrets.

---

## 1. Reset + read sources

```text
Reset. Read AGENTS.md and all project docs in order. Confirm no app code/package.json/README/CI/checks exist. Summarize confirmed MVP, stack, roles, non-goals, booking/payment/seat invariants. List pending + contradictions. Change nothing.
```

## 2. Capture scope + pending register

```text
From docs/requirements.md + USER-JOURNEY + design §1 + ARCHITECTURE + DATABASE + API + ACCEPTANCE-CRITERIA, output a compact scope table: in/out, roles, constraints, non-goals, unresolved items. Only A2+A3 resolved. No invented defaults; no implementation.
```

## 3. Design roles + auth

```text
Design roles/auth only: passenger/operator/admin; server-side every request; no self-promotion; operator scope; ownership; 401/403/404; verified email before booking; sessions/cookies/CSRF at high level; no public admin. Flag U4/A11/A9/C-4/AR-*. No code.
```

## 4. Design data model

```text
Design MongoDB Atlas + Mongoose data model. Use users, sessions, email_verification_tokens, routes, fares, trains, departures, bookings, payments. ObjectId. No stations/schedules/seats/seat_holds/notifications/outbox/extra collections. Departure embeds exactly 100 seats. Booking snapshots + totalMinor + currency. Integer minor money. UTC. Mark fields/indexes pinned vs pending vs naming-choice. No invented schema.
```

## 5. Design routes + trains + fares

```text
Design routes (origin/destination/active; no stations) + trains (code/name/operatorId; no capacity/fare/status) + fares (one per route; admin-only; integer ≥1 + explicit currency; new bookings only; no operator fare; no invented price). Flag U6 matching, A1, A7, A8, U3, U4, DELETE-with-dependents. No code.
```

## 6. Design schedules / departures

```text
Design concrete dated departures (not schedules collection). trainId + routeId + departureAt UTC; unique (trainId,departureAt); future-only listing/booking; exactly 100 embedded seats created; no capacity/status/fare/recurrence. Flag A4, A10, U2, AR-8, U3, A13; report API-C1 baseline PATCH/DELETE vs no booked edit/no deletion. No invented rule.
```

## 7. Design seat selection + availability

```text
Design seat map + selection. Specific seats; no seat class; no per-person cap; no waitlist; sold/blocked not selectable; no real-time. Free=AVAILABLE+bookingId==null after lazy expiry. Block/unblock only unsold + scope + atomic; can't block sold/held; capacity fixed. Flag A5,A8,A12,U3. No code.
```

## 8. Design 10-minute hold + lazy expiry

```text
Design 10-min hold. Atomic single-doc claim at booking creation; no partial; no read-then-write; no cron; no TTL on holds. expiresAt=createdAt+10min; active while PENDING_PAYMENT+expiresAt>now; conditional expiry can't race CONFIRMED; release first; release seats; no extension. Cover triggers + ordering. A2 resolved; no invented retry.
```

## 9. Design booking state machine

```text
Design bookings. Only passenger verified; one departure; ≥1 specific seat; no cancellation; no cap. PENDING_PAYMENT|CONFIRMED|EXPIRED|PAYMENT_FAILED|MANUAL_REVIEW. explicit conditional transitions only. Cover seats kept/released/untouched; fare snapshot; total=fare×seatCount; server recompute; no arbitrary writes. Flag A1,A5,A6,U1,U5,U7,AR-7; PAYMENT_FAILED ordering; MANUAL_REVIEW ordering pending.
```

## 10. Design SSLCommerz payment

```text
Design payments + SSLCommerz sandbox-first replaceable provider. payments INITIATED|PAID|PAYMENT_FAILED; N payments:1 booking; unique providerTxnId; server amount==totalMinor; currency match; server verify status+amount+currency+txn; PAID-first + conditional PENDING_PAYMENT→CONFIRMED; idempotent/replay-safe; retry only while PENDING+unexpired+seats held; no raw payloads; no invented signature/provider mapping. Cover IPN + /success + /fail + /cancel verify-first; unverified no-op; /fail,/cancel owner-or-verify. No cancellation/refund. Flag A1,A3,U5,U8,paymentRedirectUrl,providerTxnId,PAYMENT_FAILED,AD-7/8.
```

## 11. Design paid-after-expiry `MANUAL_REVIEW`

```text
Design A3. Payment verified after expiry + seat unavailable → MANUAL_REVIEW; notify; no reassign; no auto-refund; no auto-confirm; no seat promise; payment PAID + booking MANUAL_REVIEW; EXPIRED→MANUAL_REVIEW; PENDING_PAYMENT→MANUAL_REVIEW; no cancellation/refund; no pinned out-transitions. Flag U5, no notif field, no endpoint, no resolved*. A3 resolved; nothing invented.
```

## 12. Design email + Resend

```text
Design Resend backend-only. Verification email (hashed single-use token) + booking confirmation + MANUAL_REVIEW review notice. After DB commit; awaited; short timeout; no rollback; no duplicate; no public email endpoints; no notifications/outbox; confirmationEmailSentAt set once after success; no pinned MANUAL_REVIEW field; no reset unless A9. No secrets/PII. Flag A9,U1,U5,AR-4,AR-6,resend path pending. No code.
```

## 13. Design REST API contract

```text
Design REST /api JSON. Baseline docs/design.md §4 + DATABASE + API/openapi. Success {data,meta}; lists page/limit≤100; error {error:{code,message,details?}}. Pinned codes only; no invented. Cover auth, users, trains, routes+fare, departures, search, seat block/unblock+manifest, bookings+retry, SSLCommerz callbacks, email, operator/admin composition. No cancellation/refund/waitlist/fare-operator/user-operator. No invented endpoints. Flag pending codes/paths + API-C*.
```

## 14. Design passenger journey + screens

```text
Design passenger journey + states. register→verify→login→search→seat map→select→passenger info→Pay→10-min pending→SSLCommerz→CONFIRMED/MANUAL_REVIEW/PAYMENT_FAILED/EXPIRED→email→history. No cancellation/refund; no fake ticket; honest statuses. Flag A1,A5,A6,A10,U1,U6,U7,U8,C-4. No app code.
```

## 15. Design operator journey + screens

```text
Design operator journey + states. Login→own trains→own departures→seat map→block/unblock unsold→manifest if approved. No fare access; no user mgmt; no other trains; no capacity change; no cancellation. No dashboard endpoint invented. Flag U2,U3,U4,A7,A8,A12,AR-8; no fare-operator contradiction silently fixed.
```

## 16. Design admin journey + screens

```text
Design admin journey + states. Full platform; manage routes/trains/fares/departures/users/roles/operator assignments; monitor bookings+payments; flag MANUAL_REVIEW. No cancellation/refund; no invented admin paths; no MANUAL_REVIEW resolution; no last-admin rule; no public admin. Flag U4,U5,U6,U7,A11,last-admin,admin paths,C-2. No code.
```

## 17. Design validation + errors + security

```text
Design boundary validation + one safe error envelope. Zod-style + Mongoose second layer + service invariants; reject unknown fields; no raw body to DB; no injection; ObjectId checks; no trusted client fields; no secrets/PII logs; no stack/Mongo/internal ID leaks; no invented codes. CSRF/cookies/CORS/RBAC/404-vs-403. No rate-limit claim unless implemented. Flag AR-1,AR-2,AR-4,AR-5,AD-*.
```

## 18. Design MongoDB Atlas + Mongoose + Vercel ops

```text
Design ops at high level only. MongoDB Atlas + Mongoose; unique indexes + atomic single-doc updates; no read-then-write; no multi-doc transaction required; explicit transitions; cached connection; bufferCommands:false; autoIndex:false prod + syncIndexes once; least privilege; no DB from Next.js. No scaffolding. Flag AD-1/2/3/4/5/10/11/12/14/15 + AR-1/3 + no destructive DB + §11 approval. No commands invented.
```

## 19. Turn design into acceptance criteria + test plan

```text
Using docs/ACCEPTANCE-CRITERIA.md style, output GWT scenarios for success/failure/validation/authorization/edge. Cover server authority; RBAC+scope+ownership; no invented; no non-goals; seat concurrency; 100 cap; 10-min hold; lazy; PAID-first; idempotency; MANUAL_REVIEW; email once; no duplicate; fare snapshot; no operator fare; no cancellation/refund/waitlist; no arbitrary transitions. No tests run; no code.
```

## 20. Produce implementation plan only

```text
Produce ordered implementation plan, no code. Foundation→auth→RBAC→routes/fares→trains→departures→seats→hold→booking→payment→email→operator→admin→hardening. Reuse docs/planning/* if useful. Mandatory concurrency + idempotency + payment + transition + authorization tests. List pending gates + AGENTS.md §11 approvals + no invented + no checks. Smallest changes. Not a commitment.
```

## 21. Final consistency + pending + contradiction review

```text
Review all outputs against sources. No invented; no non-goals; no silent contradiction resolution; no app code; no dependency adds; no production/external/DB/payment/email. Output changed docs (if any), pending, contradictions, blockers, no checks run. Per AGENTS.md §10 say no lint/typecheck/test/build; no commands invented. Stop for approval before any pending/contradiction/public-API/dependency/DB/production/external action.
```
