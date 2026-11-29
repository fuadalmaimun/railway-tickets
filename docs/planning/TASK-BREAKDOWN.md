# Task Breakdown — MVP

Status: **planning document**. No application code; nothing implemented; pending not assumed. Companion `EPICS.md`, `MILESTONES.md`, `PROJECT-TIMELINE.md`, `DEPENDENCIES.md`. Acceptance `docs/ACCEPTANCE-CRITERIA.md`. Contract `docs/API.md`+`docs/openapi.yaml`. Schema `docs/DATABASE.md`. Baseline `docs/design.md` §4. `AGENTS.md`.

**Effort unit:** person-hours (**h**), realistic engineering, **not a commitment**; excludes pending-decision resolution, external onboarding, production release. **Execution order** = table order per epic; global order `PROJECT-TIMELINE.md`; hard prerequisites `DEPENDENCIES.md`. Tasks marked `PENDING-GATE X` must pause for `X` (`docs/design.md` §1; `docs/USER-JOURNEY.md` §6; `docs/ARCHITECTURE.md` §14; `AGENTS.md` §3/§11). `PROPOSED` not approved. No invented rule. **No app code emitted here.**

**Cross-cutting on every task** (not repeated): TS strict no `any`; smallest change; no unrelated edits; validation at boundary (Zod + Mongoose + invariants; reject unknown; ObjectId; no injection; no client trust); one error envelope + pinned codes; server-side RBAC + scope + ownership; no secrets/PII in logs; UTC; integer minor money + `currency` (**A1**); explicit transitions no arbitrary writes; **no cancellation/refund/waitlist/seat-class/capacity/fare-operator; no invented rule; `AGENTS.md` §11 approval for deps/prod/external; `AD-10` pending.** Tests per `AGENTS.md` §8 (critical; concurrency; idempotency; no real network; not weaken). Docs updated `AGENTS.md` §9.

---

## `EPIC-00` Foundation & approval gates  (~80h)

| Task | Title | What | Est h | Depends | Gate | Acceptance/Ref |
|---|---|---|---|---|---|---|
| `T-FND-01` | Resolve/confirm pending architecture | Sign-off `AD-1,AD-2,AD-3,AD-10,AD-11,AD-12,AD-15`, `AR-1,AR-2,AR-4,AR-5`, `A11`, `A1`, `U4` as adopted; record decisions; no invented. | 8 | — | PENDING-GATE | `ARCHITECTURE.md` §0/§14; `AGENTS.md` §11 |
| `T-FND-02` | Scaffold monorepo + workspace | pnpm workspace; `apps/web`,`apps/api`,`packages/shared`; TS strict; **no app feature code**; `.env.example` no secrets; no package add w/o approval. | 8 | `T-FND-01` | AD-1 PENDING | `ARCHITECTURE.md` §12/§13 |
| `T-FND-03` | Express app + Vercel entrypoint | app assembly; `api/index.ts` export; `listen` local only; JSON + urlencoded(IPN); trust proxy; no `listen` prod. | 6 | `T-FND-02` | AD-1/AD-2 | `ARCHITECTURE.md` §12 |
| `T-FND-04` | MongoDB Atlas + Mongoose connect | cached promise `globalThis`; `maxPoolSize` small; `serverSelectionTimeoutMS`; `bufferCommands:false`; `autoIndex:false` prod; `syncIndexes()` `db:indexes`; model-reg guard; no prod pointing. | 8 | `T-FND-02`,`T-FND-03` | AD-14/AR-3 | `ARCHITECTURE.md` §7/§12; `DATABASE.md` |
| `T-FND-05` | Mongoose schemas + enums per `DATABASE.md` | `users`,`sessions`,`email_verification_tokens`,`routes`,`fares`,`trains`,`departures`,`bookings`,`payments`; `timestamps`; `_id`; no extra collections; `seats[100]`; `_id:false` embedded; integer money; enums; no `any`. | 12 | `T-FND-04` | A1 PENDING | `DATABASE.md`; `ARCHITECTURE.md` §7 |
| `T-FND-06` | Indexes + unique constraints | `users.email`,`trains.code`,`routes(origin,destination)`,`fares.routeId`,`departures(trainId,departureAt)`,`(routeId,departureAt)`,`sessions.tokenHash`,`email_verification_tokens.tokenHash`,`payments.providerTxnId`,`bookings(userId,createdAt)`,`(status,expiresAt)`,`(departureId,status)`; TTL `sessions`,`email_verification_tokens`; **no TTL bookings; no `rate_limits`.** | 6 | `T-FND-05` | AD-14/AR-4 | `DATABASE.md` §23; `ARCHITECTURE.md` §7 |
| `T-FND-07` | Validation layer | Zod boundary + Mongoose second; reject unknown; ObjectId; no raw req.body; nothing saved invalid. | 8 | `T-FND-03` | AD-10 PENDING | `ARCHITECTURE.md` §11 |
| `T-FND-08` | Error envelope + central middleware | `AppError`; one envelope; pinned codes; duplicate→409; validation→400; invalid id→400; unknown→500 safe; no leak; log request id + safe cause; no PII. | 6 | `T-FND-03` | AD-11 PENDING | `design.md` §4; `ARCHITECTURE.md` §11 |
| `T-FND-09` | Security baseline | Helmet; CORS exact + creds no wildcard; HTTPS/HSTS; CSRF SameSite+Origin; secure HttpOnly cookie; secrets server-only; no PII/secret logs; rate-limit hook **AR-2 PENDING not claimed**. | 8 | `T-FND-03` | AR-1/AR-2 PENDING | `ARCHITECTURE.md` §11 |
| `T-FND-10` | Shared types/enums/errors | `packages/shared` roles/statuses/codes/request schemas; small; no server-only. | 4 | `T-FND-02` | — | `ARCHITECTURE.md` §13 |
| `T-FND-11` | Test scaffolding | unit/integration; disposable Mongo for concurrency; no real network/payment; deterministic; not weaken. | 8 | `T-FND-04` | — | `AGENTS.md` §8; `design.md` §5 |
| `T-FND-12` | Seed (non-production) + first admin | `db:seed` **A11 pending**; no invented data; no real customer data; no production. | 6 | `T-FND-05`,`T-FND-06` | A11 PENDING | `ARCHITECTURE.md` §12 |
| `T-FND-13` | 10-min hold constant + provider/Resend wrappers shells | approved-config hold; SSLCommerz interface (`initiate`,`verify`) shell (**AD-7 pending**); Resend wrapper shell (**AD-9**); no provider calls yet. | 6 | `T-FND-03` | AD-7/AD-9 PENDING | `ARCHITECTURE.md` §9/§10 |

**Epic total ~94h.** No feature behavior; no invented rule; no cancellation/refund/waitlist/seat-class; no extra collection/endpoint.

---

## `EPIC-01` Authentication  (~120h)

| Task | Title | What | Est h | Depends | Gate | Ref |
|---|---|---|---|---|---|---|
| `T-AUTH-01` | Register passenger | validate `{fullName,email,password}`; email trim/lower/unique; **hashed** (AR-5 pending; bcryptjs12 PROPOSED); create unverified `passenger`; no public admin; `role` body ignored; no plaintext; `passwordHash` not returned. | 8 | `T-FND-*`,`T-EMAIL-*`(reg email) | AR-5/C-2 PENDING | `AC-AUTH-01/02/04/05`, `USER-JOURNEY`1.1 |
| `T-AUTH-02` | Verification token issue | 32-byte random; SHA-256 stored; raw only emailed; single-use; expiring (AR-4 pending;24h PROPOSED); `email_verification_tokens`. | 6 | `T-AUTH-01` | AR-4 PENDING | `AC-AUTH-02`,`ARCHITECTURE`§5 |
| `T-AUTH-03` | Registration email trigger | call `EPIC-09`; no rollback on send failure; safe log. | 3 | `T-EMAIL-01`,`T-AUTH-02` | AR-6 | `AC-EMAIL-01`,`AC-AUTH-03` |
| `T-AUTH-04` | Verify email | consume token; conditional set `emailVerifiedAt`; idempotent; invalid/expired/used states; no leak; `usedAt`. | 6 | `T-AUTH-02` | — | `AC-AUTH-07..10`, `USER-JOURNEY`1.2 |
| `T-AUTH-05` | Resend verification | rate-limited; new token; invalidates nothing unless issued; generic success; no enumeration; no `A9`. | 5 | `T-AUTH-02`,`T-EMAIL-01` | AR-2 PENDING | `AC-AUTH-11`,`AC-EMAIL-01` |
| `T-AUTH-06` | Login | verify hashed; same generic error; no enumeration; **rotate session**; create session (SHA-256 token; random 256-bit; server-issued; not JWT; revocable; `expiresAt` checked; AR-4 pending); set cookie; no password logging; `400/401/429/500`. | 10 | `T-AUTH-01` | AR-4/AD-3 PENDING | `AC-AUTH-13/14`, `USER-JOURNEY`1.3 |
| `T-AUTH-07` | Session persistence + `expiresAt` | `sessions`; explicit check; TTL not sole; no raw token; no role snapshot. | 4 | `T-FND-*`,`T-AUTH-06` | AR-4 | `ARCHITECTURE`§5/§12 |
| `T-AUTH-08` | `requireAuth` middleware | hash cookie token; load session + user; attach `{userId,role,emailVerified}`; 401; no client trust. | 5 | `T-AUTH-07`,`T-FND-*` | — | `ARCHITECTURE`§5; `AC-AUTH-18` |
| `T-AUTH-09` | `requireVerifiedEmail` (booking) | booking only; `EMAIL_NOT_VERIFIED` 403; order after `requireAuth`. | 3 | `T-AUTH-08`,`EPIC-02` | C-4 PENDING | `AC-AUTH-12` |
| `T-AUTH-10` | Logout | delete session; clear cookie; no restore; 401. | 3 | `T-AUTH-08` | — | `AC-AUTH-16`, `USER-JOURNEY`1.5 |
| `T-AUTH-11` | `GET /auth/me` | current user; no `passwordHash`; no token; no payment; 401. | 3 | `T-AUTH-08` | — | `AC-AUTH-17`, `design.md`§4 |
| `T-AUTH-12` | CSRF Origin + cookie config | SameSite=Lax + Origin on state-changing; HttpOnly/Secure; **cookie name NOT PINNED**; CORS (`AR-1`). | 5 | `T-FND-09` | AR-1 | `ARCHITECTURE`§11; `API.md`§1 |
| `T-AUTH-13` | Rate limiting auth (`AR-2` pending) | intended login/register/resend/booking; **not claimed**; `429 RATE_LIMITED`; mechanism pending; no Redis; no in-memory. | 4 | `T-FND-09` | AR-2 PENDING | `ARCHITECTURE`§11; `API.md`§1 |
| `T-AUTH-14` | `forgot-password`/`reset-password` — **not built** | **A9 PENDING**; no `password_reset_tokens`; no reset email. | 0 | — | A9 PENDING-GATE | `AC-AUTH-19`, `design.md`§4, `ARCHITECTURE`§5 |
| `T-AUTH-15` | Auth tests | register/verify/resend/login/logout/me; session rotate/revoke; no enumeration; unverified booking block; scope; authz. | 10 | `T-AUTH-*` | — | `AGENTS.md`§8; `docs/ACCEPTANCE-CRITERIA.md`§1 |

**Epic total ~75h.** PENDING `A9,A11,U4,AR-4,AR-5,AR-2,AD-3,C-4,C-2`,cookie name. `A9` task is 0h/not built.

---

## `EPIC-02` Roles & Authorization  (~60h)

| Task | Title | What | Est h | Depends | Gate | Ref |
|---|---|---|---|---|---|---|
| `T-RBAC-01` | Role model | exactly `passenger`/`operator`/`admin` lowercase; one; self-register=`passenger`; default; enum; no other; `C-2` reported. | 3 | `T-FND-05` | C-2 | `requirements.md`§Roles; `DATABASE.md`§3 |
| `T-RBAC-02` | `requireRole` middleware | server-side; read live; no client trust; 403; no UI reliance. | 4 | `T-AUTH-08` | — | `ARCHITECTURE`§5 |
| `T-RBAC-03` | Ownership scope `requireOwner` | passenger own `userId==caller`; else 404; no leak. | 3 | `T-AUTH-08` | — | `ARCHITECTURE`§5; `AC-ROLE-11` |
| `T-RBAC-04` | Operator scope | `departure.trainId→trains.operatorId==caller`; own only; out-of-scope→404; admin-only→403. | 5 | `T-RBAC-02`,`EPIC-04`,`EPIC-05` | A7 PENDING | `ARCHITECTURE`§5; `AC-ROLE-10` |
| `T-RBAC-05` | No escalation / no arbitrary writes | client `role`/`status`/identity ignored; no self-promote; no arbitrary status; explicit transitions. | 4 | `T-RBAC-02` | — | `AGENTS.md`§7 |
| `T-RBAC-06` | Role change effective immediate | read live; no re-issue; admin `PATCH /users/:id/role`. | 3 | `T-RBAC-02`,`EPIC-13` | — | `ARCHITECTURE`§5; `AC-ROLE-04` |
| `T-RBAC-07` | Admin `PATCH /users/:id/role` | admin; enum; invalid rejected; `passwordHash` not returned; `U4`; removing-last-admin pending. | 5 | `T-RBAC-*`,`EPIC-13` | U4,removing-last-admin PENDING | `design.md`§4; `USER-JOURNEY`§4.2 |
| `T-RBAC-08` | Operator provisioning | `POST /trains/:id/operator` admin; `operatorId` null/`role=operator`; `A7`; **operator create vs promote `U4`**; no invented admin-create; `A11`. | 5 | `T-RBAC-*`,`EPIC-04`,`EPIC-13` | U4,A7,A11 PENDING | `AC-ROLE-05`, `ARCHITECTURE`§6 |
| `T-RBAC-09` | Role/capability tests | every role; scope; ownership; 401/403/404; no escalation; immediate effect. | 8 | `T-RBAC-*` | — | `AGENTS.md`§8; `AC-ROLE-*` |
| `T-RBAC-10` | No-fare / no-user-mgmt operator enforcement | operator can't read/set fares; can't manage users; can't payments; can't other trains; no capacity. | 4 | `T-RBAC-*` | — | `requirements.md`§Roles; `AC-OPERATOR-03` |
| `T-RBAC-11` | `C-2` role-casing reconciliation doc | lowercase wins; `USER-JOURNEY` `OPERATOR`/`ADMIN` reported; no invented. | 2 | — | C-2 | `DATABASE.md`C-2; `API-C5` |

**Epic total ~46h.**

---

## `EPIC-03` Train Search  (~50h)

| Task | Title | What | Est h | Depends | Gate | Ref |
|---|---|---|---|---|---|---|
| `T-SRCH-01` | `GET /api/routes` public active | `?origin=&destination=` `U6`; page/limit; `data,meta`; no fare; no stations. | 4 | `EPIC-00`,`EPIC-04`,`T-RBAC-*` | U6,C-1,API-C6 | `design.md`§4; `AC-SEARCH-01` |
| `T-SRCH-02` | `GET /api/departures` search | `?routeId=&date=`; public; **future only**; invalid past rejected; `train`,`route`,`departureAt`,`fare`,`freeSeatCount`,`totalSeats=100`; **lazy expiry**; `U6`; `A10`; `A1`. | 10 | `EPIC-05`,`EPIC-06`,`EPIC-07`,`T-SRCH-01` | U6,A10,A1,A4,A5 | `design.md`§3/§4; `AC-SEARCH-03`; `ARCHITECTURE`§8 |
| `T-SRCH-03` | `GET /api/departures/:id` | detail; `fare`; `seatMap[{number,status,sold?}]`; lazy; no names public; 404; passed rejected; operator scope own; admin. | 6 | `EPIC-06`,`EPIC-07`,`T-RBAC-*` | U6,A1,A5,A8 | `design.md`§4; `AC-SEARCH-01`,`AC-SEATSEL-01` |
| `T-SRCH-04` | Fare read on departure + missing-fare | fare shown; missing→"Fare not set" + blocked; no invented price; `FARE_NOT_SET` name not pinned. | 3 | `EPIC-04` | A1,FARE_NOT_SET | `USER-JOURNEY`§4.3; `AC-SEARCH-05`,`AC-TRAIN-08` |
| `T-SRCH-05` | Lazy-expiry-before-read wiring | before free-seat count + seat map. | 3 | `EPIC-07` | — | `ARCHITECTURE`§8; `AC-HOLD-05` |
| `T-SRCH-06` | Honest empty + validation + no real-time + no waitlist | empty `data:[]`; no nearby; `400`; no real-time; no re-read guarantee; no waitlist; no invented. | 3 | `T-SRCH-*` | U6 | `USER-JOURNEY`§2.1/§2.2; `AC-SEARCH-04/07/10` |
| `T-SRCH-07` | `U6` matching capture (pending) + `API-C6` | exact/partial/case/date-required/filter pending; no stations; report. | 2 | — | U6 PENDING,API-C6 | `USER-JOURNEY`U6; `DATABASE.md`C-1 |
| `T-SRCH-08` | Search tests | route+date; future; fare; free-seat after lazy; empty; validation; no real-time; authz; scope; currency-agnostic. | 8 | `T-SRCH-*` | — | `AGENTS.md`§8 (search tested where booking-critical) |
| `T-SRCH-09` | `A10` timezone reconciliation (pending) + `A1` currency (pending) | UTC stored; display/search pending; no hardcode. | 2 | — | A10,A1 PENDING | `ARCHITECTURE`§7; `USER-JOURNEY`§2.1 |

**Epic total ~41h.**

---

## `EPIC-04` Train Management  (~90h)

| Task | Title | What | Est h | Depends | Gate | Ref |
|---|---|---|---|---|---|---|
| `T-TRAIN-01` | `GET /api/trains` + `GET /api/trains/:id` | operator own + admin; `U3`; public-listing not pinned; no fare leak; no `passwordHash`. | 4 | `EPIC-00`,`T-RBAC-*` | U3,C-2 | `design.md`§4; `AC-TRAIN-02` |
| `T-TRAIN-02` | `POST /api/trains` admin | unique `code`,`name`,`operatorId?`; no capacity/fare/status/seat-class; duplicate→409; operator create `U3`. | 6 | `T-TRAIN-01`,`EPIC-02` | U3,A7 PENDING | `AC-TRAIN-01`, `USER-JOURNEY`§4.3 |
| `T-TRAIN-03` | `PATCH /api/trains/:id` | `name`/`code`/`operatorId`; unique recheck; no capacity/fare/status; operator `U3`; scope. | 5 | `T-TRAIN-02` | U3 PENDING | `AC-TRAIN-03` |
| `T-TRAIN-04` | `DELETE /api/trains/:id` — no invented rule | baseline; **no rule for train with departures/bookings; not invented; `U3`; no cancellation; no cascade.** | 3 | `T-TRAIN-02` | U3 PENDING,delete-with-dependents NOT PINNED | `AC-TRAIN-03`,`API.md`§4 |
| `T-TRAIN-05` | `POST /api/trains/:id/operator` admin | `operatorId` null/`role=operator`; `A7`; `U4`; scope update. | 4 | `T-TRAIN-02`,`EPIC-02` | A7,U4 PENDING | `design.md`§4; `AC-TRAIN-04` |
| `T-TRAIN-06` | Routes `GET/POST/PATCH/DELETE /api/routes` admin | `(origin,destination,active)`; unique; duplicate→409 "This route already exists"; trim; no fare; **no `stations`; `C-1`; `API-C6`; no invented cascade; `U6`.** | 8 | `EPIC-00`,`EPIC-02` | U6,C-1,API-C6 | `AC-TRAIN-06`, `USER-JOURNEY`§4.3 |
| `T-TRAIN-07` | `GET /api/routes` public active + matching pending | `?origin=&destination=` `U6`. | 3 | `T-TRAIN-06` | U6 | `AC-SEARCH-01` |
| `T-TRAIN-08` | `PUT /api/routes/:id/fare` admin | **one fare/route**; integer ≥1 no floats; zero/neg rejected; `currency` `A1`; admin-only; **not operator**; applies **new** only; snapshot; no history; no invented price; missing→blocked. | 8 | `T-TRAIN-06`,`EPIC-02` | A1 PENDING | `requirements.md`finalized#1; `USER-JOURNEY`§4.3; `AC-TRAIN-07` |
| `T-TRAIN-09` | Fare snapshot + total server compute | `totalMinor=fare×seatCount`; `fareSnapshot`; immutable; client amounts ignored; no floats. | 6 | `T-TRAIN-08`,`EPIC-08` | A1 | `AGENTS.md`§7; `AC-BOOKING-01` |
| `T-TRAIN-10` | No-fare / no-operator-fare enforcement | missing→"Fare not set"+blocked; operator no fare read/set; no invented price. | 4 | `T-TRAIN-08`,`T-RBAC-*` | A1,FARE_NOT_SET | `AC-TRAIN-08/09`, `USER-JOURNEY`§4.3 |
| `T-TRAIN-11` | `A4` recurring vs concrete reconciliation (pending) | concrete PROPOSED; no recurrence built. | 2 | — | A4 PENDING | `design.md`A4; `ARCHITECTURE` |
| `T-TRAIN-12` | Train/route/fare tests | unique; duplicate; scope; no-fare; integer; applies-new-only; snapshot; no operator fare; no capacity; authz. | 8 | `T-TRAIN-*` | — | `AGENTS.md`§8 (pricing!); `docs/ACCEPTANCE-CRITERIA.md`§4 |
| `T-TRAIN-13` | No invented fields/cascades + `C-1`/`API-C6` docs | no `stations`/`schedules`; no `departure.status`; no cancellation; no extra. | 3 | — | C-1,API-C6 | `DATABASE.md`; `API.md` |

**Epic total ~64h.** Pricing tests mandatory.

---

## `EPIC-05` Schedule / Departure Management  (~70h)

| Task | Title | What | Est h | Depends | Gate | Ref |
|---|---|---|---|---|---|---|
| `T-SCHED-01` | `GET /api/departures` scoped listing | operator own + admin + public read; `routeId`,`trainId`,`page`,`limit`,`own/all`; `data,meta`. | 4 | `EPIC-04`,`T-RBAC-*`,`EPIC-07` | U3,U6 | `API.md`§5; `AC-TRAIN-10` |
| `T-SCHED-02` | `POST /api/departures` | `{trainId,routeId,departureAt UTC future?}`; concrete `A4`; only future listed; **unique `(trainId,departureAt)`→409 "A departure already exists at this time"**; **create exactly 100 seats**; no `capacity/status/seats/fare`; operator own `U3`; admin; `A10`. | 8 | `EPIC-04`,`EPIC-02`,`EPIC-07` | U3,A4,A10,A5 PENDING | `design.md`§4; `AC-TRAIN-10`,`AC-OPERATOR-05`; `ARCHITECTURE`§8 |
| `T-SCHED-03` | `PATCH /api/departures/:id` | edit; no capacity/seat-structure/fare/status; operator own `U3`; **`U2`/`AR-8`; until decided refuse `departureAt`/`routeId` once any booking; no silent change; no cancellation**; unique recheck. | 8 | `T-SCHED-02` | U2,AR-8,U3 PENDING,API-C1 | `ARCHITECTURE`§8; `USER-JOURNEY`§3.3; `AC-TRAIN-11` |
| `T-SCHED-04` | `DELETE /api/departures/:id` — `U2`/`AR-8` pending no deletion | baseline; **until `U2` decided no departure deletion; no booked deletion; no cancellation; `A13` pending; `API-C1`.** | 3 | `T-SCHED-02` | U2,AR-8,A13 PENDING,API-C1 | `ARCHITECTURE`§8; `API.md`§5 |
| `T-SCHED-05` | Embedded 100-seat structure create | `number`,`AVAILABLE`,`bookingId=null`; `_id:false`; invariant; no add/remove; no class; `A5`. | 5 | `T-FND-05`,`T-SCHED-02` | A5 PENDING | `ARCHITECTURE`§8; `DATABASE.md`§11/§15; `AC-HOLD-01` |
| `T-SCHED-06` | `U2`/`AR-8` reconciliation + `API-C1` docs (pending) | contradiction `design.md` baseline vs `ARCHITECTURE` no-deletion + no-edit-after-booking; no invented; no cancellation. | 2 | — | U2,AR-8 PENDING,API-C1 | `API.md`API-C1; `DATABASE.md` |
| `T-SCHED-07` | `A13` departure cancellation — **not built** | no `CANCELLED`; no `departure.status`; `A13` pending. | 0 | — | A13 PENDING-GATE | `design.md`A13; `ARCHITECTURE` |
| `T-SCHED-08` | Schedule tests | create; unique; 100 seats; future; scope; no capacity; no fare; `U2/AR-8` guard; no cancellation; no `schedules` collection. | 8 | `T-SCHED-*` | — | `AGENTS.md`§8; `AC-TRAIN-10/11` |
| `T-SCHED-09` | No `schedules` collection; concrete-vs-recurring `A4` | `departures`; `A4` pending. | 2 | — | A4,C-1 PENDING | `DATABASE.md`; `API-C6` |

**Epic total ~40h.**

---

## `EPIC-06` Seat Selection & Seat Availability  (~80h)

| Task | Title | What | Est h | Depends | Gate | Ref |
|---|---|---|---|---|---|---|
| `T-SEAT-01` | Seat map read | `number`,`status`,sold derive; `bookingId`; **no names**; `AVAILABLE|BLOCKED`; no class; no real-time. | 4 | `EPIC-05`,`EPIC-07` | A5 PENDING | `ARCHITECTURE`§8; `AC-SEATSEL-01` |
| `T-SEAT-02` | Selection validation | `seatNumber` integer; unique in array; count≥1; no max; no per-person cap; in-range; existing; available; no class; `A5`. | 5 | `T-SEAT-01` | A5 PENDING | `ARCHITECTURE`§8; `AC-SEATSEL-03/04`; `design.md`§4 |
| `T-SEAT-03` | Total from server fare | `totalMinor=fare×seatCount`; no client price; no price edit; `currency` `A1`. | 3 | `EPIC-04`,`T-SEAT-02` | A1 PENDING | `AGENTS.md`§7; `AC-SEATSEL-03`,`AC-BOOKING-01` |
| `T-SEAT-04` | `A6` per-seat passenger info (pending) | required; one `passengerName` PROPOSED; no age/gender/ID added; nothing persisted before booking; `A6`. | 4 | `T-SEAT-02` | A6 PENDING | `USER-JOURNEY`§2.4; `design.md`A6; `AC-SEATSEL-07/08` |
| `T-SEAT-05` | Conflict + refresh | stale-map safe; `409 SEAT_UNAVAILABLE`; refreshed map; no booking on conflict; seat-taken-while-filling. | 4 | `EPIC-07`,`EPIC-08` | — | `USER-JOURNEY`§2.4/§5; `AC-SEATSEL-05` |
| `T-SEAT-06` | Block unsold seat `POST .../block` | atomic `→BLOCKED` `bookingId==null`; sold can't; sold-concurrent reject; operator own + admin; `A8`; `U3`. | 6 | `T-SEAT-01`,`T-RBAC-*`,`EPIC-07` | A8,U3 PENDING | `ARCHITECTURE`§8; `design.md`§4; `AC-SEATSEL-09`,`AC-OPERATOR-07` |
| `T-SEAT-07` | Unblock `POST .../unblock` | atomic `→AVAILABLE` `bookingId==null`; sold can't; `A8`. | 4 | `T-SEAT-06` | A8 PENDING | `ARCHITECTURE`§8; `USER-JOURNEY`§3.4 |
| `T-SEAT-08` | Capacity invariant 100 + no class + no per-person cap | fixed; no add/remove; no operator capacity; no waitlist; no seat-class. | 3 | `T-FND-05`,`EPIC-05` | — | `requirements.md`; `AGENTS.md`§0 |
| `T-SEAT-09` | Seat availability correctness tests | free calc; lazy; blocked/sold; concurrency; no oversell; cap-100; no class; no per-person; conflict. | 8 | `T-SEAT-*`,`EPIC-07` | — | `AGENTS.md`§8 (100-seat cap + concurrency!); `DATABASE.md`§18 |
| `T-SEAT-10` | `A5` seat numbering reconciliation (pending) + `A8` pending | 1–100 PROPOSED; cap binding; `A8`; no invented. | 2 | — | A5,A8 PENDING | `design.md`A5/A8; `ARCHITECTURE`§8 |
| `T-SEAT-11` | Operator manifest `GET .../manifest` — `A12` pending | read-only seat+name own; no fare; no PII; `A12`. | 4 | `T-RBAC-*`,`EPIC-08` | A12 PENDING | `design.md`§4; `USER-JOURNEY`§3.4; `AC-OPERATOR-08` |

**Epic total ~43h.**

---

## `EPIC-07` 10-minute Seat Hold  (~90h; **A2 resolved**)

| Task | Title | What | Est h | Depends | Gate | Ref |
|---|---|---|---|---|---|---|
| `T-HOLD-01` | `expiresAt = createdAt+10min` UTC server-set | approved constant read from approved config; not per-record; not extended; no TTL. | 3 | `EPIC-08`,`EPIC-05` | — | `requirements.md`finalized#9; `ARCHITECTURE`§8; `AC-HOLD-04` |
| `T-HOLD-02` | Atomic multi-seat claim `findOneAndUpdate` | single doc; filter no requested seat blocked/held; `arrayFilters`; set `bookingId`; all-or-nothing; no read-then-write. | 10 | `T-SEAT-02`,`EPIC-05`,`EPIC-08` | A5 | `ARCHITECTURE`§8; `DATABASE.md`§16; `AC-HOLD-01` |
| `T-HOLD-03` | Claim fail → remove pending + `409 SEAT_UNAVAILABLE` | no partial; no charge; no payment; refreshed map; no duplicate. | 5 | `T-HOLD-02`,`EPIC-08` | — | `design.md`§3; `AC-HOLD-02`,`AC-BOOKING-04` |
| `T-HOLD-04` | Creation ordering + process-death safety + compensation | insert→claim→payment; no read-then-write; no multi-doc txn required; expires harmlessly; release at expiry; no transaction reliance. | 5 | `T-HOLD-02`,`EPIC-10` | — | `ARCHITECTURE`§8/§9; `DATABASE.md`§19; `AC-HOLD-03` |
| `T-HOLD-05` | Conditional lazy expiry | `{_id,status:PENDING_PAYMENT,expiresAt<=now}→EXPIRED`; can't race `CONFIRMED`. | 6 | `T-HOLD-01`,`EPIC-08` | — | `ARCHITECTURE`§8; `DATABASE.md`§17; `AC-HOLD-05` |
| `T-HOLD-06` | Seat release idempotent | clear `bookingId`, not `status`; where `==booking._id`; idempotent; sold not released; no `BLOCKED` conflict. | 5 | `T-HOLD-05` | — | `ARCHITECTURE`§8; `DATABASE.md`§17; `AC-HOLD-06` |
| `T-HOLD-07` | Lazy triggers wiring | before availability/claim/payment confirm; `GET /bookings/:id`; `POST /bookings/:id/payments`; payment callbacks; `GET /departures`; `GET /departures/:id`; **no cron**. | 6 | `T-HOLD-05`,`EPIC-03`,`EPIC-10`,`EPIC-08` | AD-13 | `ARCHITECTURE`§8/§12; `design.md`§3; `AC-HOLD-05/06`,`API.md`§17 |
| `T-HOLD-08` | No cron + no TTL on holds + no extension + no `seat_holds` | lazy only; TTL only `sessions`,`email_verification_tokens`; no hold extension; no renewal. | 3 | — | — | `ARCHITECTURE`§12; `requirements.md`; `DATABASE.md`§17/§23; `AGENTS.md`§7 |
| `T-HOLD-09` | `PAYMENT_FAILED` release | verified failure; conditional; release; no confirm. | 4 | `EPIC-10`,`T-HOLD-06` | — | `ARCHITECTURE`§9; `DATABASE.md`§17; `AC-PAY-03` |
| `T-HOLD-10` | `MANUAL_REVIEW` no re-claim/re-assign + safe outcome | payment `PAID` first; loser→`MANUAL_REVIEW`; seats untouched; no auto-confirm/refund. | 5 | `EPIC-10`,`T-HOLD-05`,`T-HOLD-06` | U5,A3 resolved | `ARCHITECTURE`§9; `DATABASE.md`§22; `AC-BOOKING-11`,`AC-PAY-05` |
| `T-HOLD-11` | `PAYMENT_FAILED`-vs-`EXPIRED` + `MANUAL_REVIEW` ordering (pending) | conditional keeps consistent; no invented precedence. | 2 | — | ordering PENDING | `DATABASE.md`C-6/§25; `API.md`§19/§21; `AC-HOLD-09` |
| `T-HOLD-12` | Concurrency + hold tests | two concurrent claims; multi-seat atomic; expiry vs confirm; repeated release; cap-100; no oversell; no partial; no cron; no duplicate. | 12 | `T-HOLD-*`,`EPIC-10` | — | `AGENTS.md`§8 (concurrency!); `DATABASE.md`§18; `docs/ACCEPTANCE-CRITERIA.md`§6 |

**Epic total ~66h. A2 RESOLVED.** Mandatory concurrency tests.

---

## `EPIC-08` Booking  (~110h)

| Task | Title | What | Est h | Depends | Gate | Ref |
|---|---|---|---|---|---|---|
| `T-BOOK-01` | `POST /api/bookings` | validate; `requireAuth+requireVerifiedEmail+passenger`; `EMAIL_NOT_VERIFIED`; lazy; load dept+route+fare; no fare→blocked; future/bookable; recompute `totalMinor`; `PENDING_PAYMENT` `expiresAt+10min`; fare snapshot; seat lines; atomic claim; remove on fail→409; `Payment INITIATED`; redirect; `201`. | 14 | `EPIC-01`,`EPIC-02`,`EPIC-06`,`EPIC-07`,`EPIC-04`,`EPIC-10`,`EPIC-09` | A1,A5,A6 PENDING | `design.md`§3/§4; `AC-BOOKING-01`,`AC-HOLD-01`; `ARCHITECTURE`§8 |
| `T-BOOK-02` | No client trust + unknown fields | ignore/reject `price/total/fare/amount/amountMinor/totalMinor/currency/status/paymentStatus/seat-status/bookingId/userId/role/expiresAt/providerTxnId`; no arbitrary status; identity from session. | 4 | `T-BOOK-01`,`T-FND-07` | — | `AGENTS.md`§7; `AC-BOOKING-02`; `design.md`§4 |
| `T-BOOK-03` | Server total + fare snapshot + currency + integer minor | `totalMinor=fare×seatCount`; `fareSnapshot`; `priceMinor`; `currency` match; no floats; snapshot immutable; `A1`. | 5 | `T-BOOK-01`,`EPIC-04` | A1 PENDING | `requirements.md`Booking; `DATABASE.md`§12; `AC-BOOKING-16` |
| `T-BOOK-04` | Booking schema + `bookingSeat` + `fareSnapshot` | `PENDING_PAYMENT` default; enum; immutable; no cancellation/refund fields; no `paymentId`; no `pnr`; no `seatClass`; no `manualReview`; no `resolved*`; no `idempotencyKey`; `A6`. | 5 | `T-FND-05` | A5,A6 PENDING | `DATABASE.md`§12; `ARCHITECTURE`§7/§8 |
| `T-BOOK-05` | Booking state machine | explicit conditional only; `PENDING_PAYMENT→CONFIRMED/EXPIRED/PAYMENT_FAILED/MANUAL_REVIEW`,`EXPIRED→MANUAL_REVIEW`; no arbitrary; terminal; seats on transition; no `CANCELLED`/`REFUNDED`. | 8 | `T-BOOK-04`,`EPIC-07`,`EPIC-10` | ordering PENDING | `design.md`§3; `ARCHITECTURE`§9; `DATABASE.md`§12; `AC-BOOKING-06`,`API.md`§14 |
| `T-BOOK-06` | `CONFIRMED` transition | conditional `PENDING_PAYMENT`,`expiresAt>now`,seats held,payment `PAID`; seats kept; no auto-confirm; repeated no-op. | 5 | `T-BOOK-05`,`EPIC-10`,`EPIC-07` | — | `ARCHITECTURE`§9; `AC-BOOKING-07`,`AC-PAY-02` |
| `T-BOOK-07` | `EXPIRED` via lazy (see `EPIC-07`) | wiring. | 2 | `EPIC-07`,`T-BOOK-05` | — | `AC-BOOKING-09`,`AC-HOLD-05` |
| `T-BOOK-08` | `PAYMENT_FAILED` transition | verified; conditional; seats released; no confirm; no auto-refund; retry not on `PAYMENT_FAILED`. | 5 | `T-BOOK-05`,`EPIC-10`,`EPIC-07` | API-C2,ordering PENDING | `USER-JOURNEY`§2.5; `AC-BOOKING-08`,`AC-PAY-03` |
| `T-BOOK-09` | `MANUAL_REVIEW` (**A3 resolved**) | verified + expired/not-held; payment `PAID`; no reassign; no auto-refund; no auto-confirm; notify; no `confirmationEmailSentAt`; no `resolved*`; no transitions pinned; `U5`. | 8 | `T-BOOK-05`,`EPIC-10`,`EPIC-07`,`EPIC-09` | U5,ordering PENDING | `requirements.md`finalized#10; `ARCHITECTURE`§9/§10; `DATABASE.md`§22; `AC-BOOKING-11`,`AC-PAY-05/06` |
| `T-BOOK-10` | `GET /api/bookings` own newest-first | passenger; lazy; `U7`; status filter pending; no cancel/refund; empty. | 4 | `T-BOOK-04`,`T-RBAC-*`,`EPIC-07` | U7 PENDING | `design.md`§4; `AC-BOOKING-12`,`USER-JOURNEY`§2.7 |
| `T-BOOK-11` | `GET /api/bookings/:id` own + admin | own else 404; admin monitoring; real status; `MANUAL_REVIEW` shown; no fake ticket; lazy. | 4 | `T-BOOK-10`,`T-RBAC-*`,`EPIC-13` | U1,U7,AR-7 | `AC-BOOKING-12`, `USER-JOURNEY`§2.6 |
| `T-BOOK-12` | `POST /api/bookings/:id/payments` retry | owner; pending+unexpired+seats-held recheck; new `INITIATED`+new `tran_id`; hold unaffected; not other states; `409 BOOKING_EXPIRED/SEAT_UNAVAILABLE/DUPLICATE_REQUEST`; **prior `INITIATED` + `attemptNumber` not pinned**; no auto-retry. | 6 | `T-BOOK-06`,`EPIC-10`,`EPIC-07` | prior-`INITIATED`,attemptNumber PENDING | `design.md`§4; `AC-BOOKING-14`,`AC-PAY-10`; `DATABASE.md`§20 |
| `T-BOOK-13` | No cancellation/refund/waitlist/reassignment | no `DELETE /bookings`; no cancel; no refund; no dashboard; no `CANCELLED/REFUNDED/WAITLISTED`; no reassignment; no auto-refund; manual outside. | 3 | — | — | `requirements.md`; `AGENTS.md`§0; `AC-BOOKING-15`; `API.md`§23 |
| `T-BOOK-14` | Double-submit idempotency | one booking; no dup seat/charge/email; `DUPLICATE_REQUEST`; no invented key. | 5 | `T-HOLD-02`,`EPIC-10`,`T-BOOK-01` | — | `USER-JOURNEY`§5; `ARCHITECTURE`§9; `AC-BOOKING-13`,`AC-HOLD-*` |
| `T-BOOK-15` | Booking reference `U1`/`AR-7` (pending) + no PNR/QR | ObjectId; raw-vs-human not pinned; no invented PNR/QR/PDF. | 2 | — | U1,AR-7 PENDING | `USER-JOURNEY`U1; `ARCHITECTURE`AR-7; `DATABASE.md`§1 |
| `T-BOOK-16` | Booking + state-transition + concurrency + idempotency tests | pricing; snapshot; hold; claim; transitions; `MANUAL_REVIEW`; `PAYMENT_FAILED`; retry; ownership; no cancellation; no dup. | 12 | `T-BOOK-*`,`EPIC-07`,`EPIC-10` | — | `AGENTS.md`§8 (state transitions!); `docs/ACCEPTANCE-CRITERIA.md`§7 |

**Epic total ~92h.** Mandatory state-transition + concurrency + idempotency tests.

---

## `EPIC-09` Email  (~60h)

| Task | Title | What | Est h | Depends | Gate | Ref |
|---|---|---|---|---|---|---|
| `T-EMAIL-01` | Resend wrapper backend-only + no public endpoints | no public send; no `notifications`; no outbox; awaited short timeout; no PII/secrets in email/logs; SPF/DKIM + no-reply operational. | 6 | `EPIC-00` | AD-9 | `ARCHITECTURE`§10; `API.md`§9; `API-C10` |
| `T-EMAIL-02` | Verification email | hashed single-use token link; resend rate-limited; no rollback; no token logged; verification string. | 4 | `T-AUTH-02`,`T-EMAIL-01`,`EPIC-01` | AR-4,AR-2 | `AC-EMAIL-01/02`, `USER-JOURNEY`§1.1/1.2 |
| `T-EMAIL-03` | Confirmation email `CONFIRMED` | after commit; content; `confirmationEmailSentAt` only after success; repeated IPN no resend; no fake; `U1`. | 8 | `EPIC-08`,`EPIC-10`,`T-EMAIL-01`,`EPIC-02` | U1 | `ARCHITECTURE`§10; `USER-JOURNEY`§2.6; `AC-EMAIL-03`,`AC-BOOKING-07` |
| `T-EMAIL-04` | Email failure no rollback + resend | `CONFIRMED` stays; `confirmationEmailSentAt` unset; safe log; **resend option; exact endpoint pending; `AR-6`; no cron; no outbox; no duplicate.** | 5 | `T-EMAIL-03` | AR-6,resend-path PENDING | `USER-JOURNEY`§2.6; `ARCHITECTURE`§10; `AC-EMAIL-04/05`,`API.md`§9 |
| `T-EMAIL-05` | `MANUAL_REVIEW` notice | review email; no seat; no auto-refund; support follow-up; no `confirmationEmailSentAt`; no pinned field; no notifications; `U5`. | 5 | `EPIC-08`,`EPIC-10`,`T-EMAIL-01` | U5 | `ARCHITECTURE`§10; `USER-JOURNEY`§2.6; `AC-EMAIL-06`,`AC-BOOKING-11` |
| `T-EMAIL-06` | Registration email failure no rollback | account exists; resend. | 3 | `T-EMAIL-02`,`EPIC-01` | AR-6 | `USER-JOURNEY`§1.1; `ARCHITECTURE`§10; `AC-AUTH-03` |
| `T-EMAIL-07` | `A9` reset email — **not built** | no `password_reset_tokens`. | 0 | — | A9 PENDING-GATE | `design.md`A9; `AC-EMAIL-08`,`AC-AUTH-19` |
| `T-EMAIL-08` | No extra triggers + no `notifications` + no `MANUAL_REVIEW`-email admin | no invented; no admin email endpoints. | 3 | — | API-C10 | `ARCHITECTURE`§10; `API.md`§9 |
| `T-EMAIL-09` | Email tests | verify; confirm idempotent; no duplicate; no rollback; `MANUAL_REVIEW`; no PII/secrets in email; fake Resend. | 6 | `T-EMAIL-*` | — | `AGENTS.md`§8 (email tested where booking-critical); `design.md`§5 |

**Epic total ~40h.**

---

## `EPIC-10` SSLCommerz Payment  (~140h; **A2/A3 interplay**, **A1 pending**)

| Task | Title | What | Est h | Depends | Gate | Ref |
|---|---|---|---|---|---|---|
| `T-PAY-01` | Provider interface + sandbox | `initiate(booking,amount,currency,callbackUrls)→redirectUrl`; `verify(transactionId)→{status,amount,currency,providerTxnId}`; **SSLCommerz sandbox first; replaceable; `AD-7` pending; no other provider**; server creds; no provider trust from browser. | 8 | `EPIC-00`,`EPIC-08` | AD-7 PENDING | `ARCHITECTURE`§9; `requirements.md`#4; `AC-PAY-*` |
| `T-PAY-02` | Payment schema + states | `payments` N:1; no `booking.paymentId`; `INITIATED|PAID|PAYMENT_FAILED`; `provider=sslcommerz`; integer minor + `currency` `A1`; `amountMinor==totalMinor`; unique `providerTxnId`; no raw payloads/card/secrets; no refund; no `MANUAL_REVIEW` payment; no `CANCELLED`. | 5 | `T-FND-05`,`EPIC-08` | A1,providerTxnId PENDING | `DATABASE.md`§13; `ARCHITECTURE`§9; `AC-PAY-01`,`AC-PAY-13` |
| `T-PAY-03` | Initiation | server amount; unique `tran_id`=`providerTxnId`; `Payment(INITIATED)`; call provider; return redirect; browser never supplies amount; **no standalone `POST /payments`.** | 8 | `T-PAY-01`,`T-PAY-02`,`EPIC-08`,`EPIC-07` | A1 | `ARCHITECTURE`§9; `design.md`§3; `AC-PAY-01`,`AC-BOOKING-01` |
| `T-PAY-04` | No-standalone public initiation | payment only via `POST /bookings` + `POST /bookings/:id/payments`. | 2 | `T-PAY-03` | — | `API.md`§10; `AC-PAY-01` |
| `T-PAY-05` | `POST /payments/sslcommerz/ipn` | public form-urlencoded; not session; **re-verify provider; unknown `tran_id` reject; check status+amount+currency+txn; no trust body; no invented signature; idempotent; 200; 400 unknown/unverifiable; 500; no PII/secrets logged; no raw stored.** | 12 | `T-PAY-03`,`T-PAY-01`,`EPIC-07`,`EPIC-09` | provider-mapping,AD-8 PENDING | `ARCHITECTURE`§9; `design.md`§4; `AC-PAY-07`,`AC-PAY-02/03/04`; `AGENTS.md`§7 |
| `T-PAY-06` | `GET /payments/sslcommerz/success` | verify-first; never confirm from query; redirect confirmation or `MANUAL_REVIEW`; idempotent; `U8`; `U1`. | 6 | `T-PAY-05`,`EPIC-09` | U8,U1 PENDING | `ARCHITECTURE`§9; `design.md`§4; `AC-PAY-08`,`USER-JOURNEY`§2.6 |
| `T-PAY-07` | `GET .../fail`, `GET .../cancel` security + verified failure | browser-reachable untrusted; **don't release others' seats; owner session OR provider verify; unverifiable changes nothing;** verified+owner→`PAYMENT_FAILED`+release; **no `CANCELLED`; no auto-refund.** | 8 | `T-PAY-05`,`EPIC-07`,`T-RBAC-*` | ordering PENDING | `ARCHITECTURE`§9; `design.md`§4; `AC-PAY-09`,`AC-PAY-03`; `USER-JOURNEY`§2.5 |
| `T-PAY-08` | Paid-first + conditional confirm + idempotent ordering | `PAID` first; then `PENDING_PAYMENT→CONFIRMED`; loser→`MANUAL_REVIEW`; repeated no-op; unknown reject; `providerTxnId` unique. | 8 | `T-PAY-05`,`EPIC-08`,`EPIC-07`,`T-HOLD-*` | AD-8 PENDING | `ARCHITECTURE`§9; `design.md`§3; `DATABASE.md`§21; `AC-PAY-02`,`AC-BOOKING-06`; `AGENTS.md`§7 |
| `T-PAY-09` | Verified failure `PAYMENT_FAILED` + release + no auto-refund | conditional; no confirm; `API-C2`; `C-5`; ordering pending. | 5 | `T-PAY-05`,`EPIC-07`,`EPIC-08`,`T-BOOK-08` | API-C2,C-5,ordering PENDING | `ARCHITECTURE`§9; `design.md`§3; `AC-PAY-03`,`AC-BOOKING-08`; `DATABASE.md`C-5 |
| `T-PAY-10` | `MANUAL_REVIEW` safe outcome (**A3 resolved**) | valid payment + expired/not-held→`MANUAL_REVIEW`; `PAID`; no reassign; no auto-refund; no auto-confirm; no promise; notify; `U5`; no `resolved*`; no endpoint. | 6 | `T-PAY-08`,`EPIC-07`,`EPIC-09`,`T-BOOK-09` | U5,ordering PENDING | `requirements.md`finalized#10; `ARCHITECTURE`§9; `DATABASE.md`§22; `AC-PAY-05/06`,`AC-BOOKING-11`; `API-C4` |
| `T-PAY-11` | Payment retry (see `EPIC-08`) | new `INITIATED`+`tran_id`; hold unaffected; pending-only; **prior `INITIATED` + `attemptNumber` not pinned.** | 3 | `EPIC-08`,`T-PAY-03`,`EPIC-07` | prior-`INITIATED`,attemptNumber PENDING | `design.md`§4; `AC-PAY-10`,`AC-BOOKING-14` |
| `T-PAY-12` | Money `A1` + currency match + no floats + no client amount | integer minor; explicit `currency`; `amountMinor==totalMinor`; provider-verified; `currency` value pending not hardcoded; `PUT /routes/:id/fare` uses. | 5 | `T-PAY-02`,`EPIC-04`,`EPIC-08` | A1 PENDING | `AGENTS.md`§7; `ARCHITECTURE`§9; `AC-PAY-13`,`AC-TRAIN-07` |
| `T-PAY-13` | `API-C2`/`C-5` `PAYMENT_FAILED` naming + provider mapping (pending) + admin display `C-5` | booking + payment `PAYMENT_FAILED`; mapping pending; `PENDING`-display wording; no invented. | 3 | — | API-C2,C-5,mapping PENDING | `API.md`API-C2; `DATABASE.md`C-5; `USER-JOURNEY`§4.5 |
| `T-PAY-14` | `providerTxnId` scope + provider-side ids (pending) + no invented signature | `tran_id`=`providerTxnId` unique; provider ids storage not pinned; no full payload. | 3 | — | providerTxnId PENDING | `DATABASE.md`§13/§25; `API.md`§10/§15 |
| `T-PAY-15` | No cancellation/refund/`CANCELLED`/`REFUNDED` + no auto-refund + no multi-doc txn required | no refund dashboard; manual outside; no multi-doc txn (could wrap later); ordering + conditional + `MANUAL_REVIEW`. | 3 | — | — | `requirements.md`; `AGENTS.md`§0/§7; `ARCHITECTURE`§9; `DATABASE.md`§19/§27 |
| `T-PAY-16` | Payment verification + idempotency + concurrency + security tests | re-verify; amount/currency/txn; unknown; repeated; replay; `PAID`-first; `PAYMENT_FAILED`; `MANUAL_REVIEW`; `/fail`/`/cancel` security; no trust; no dup; no auto-refund; fake provider. | 14 | `T-PAY-*`,`EPIC-07`,`EPIC-08`,`EPIC-09` | — | `AGENTS.md`§8 (payment verification + idempotency!); `design.md`§5; `docs/ACCEPTANCE-CRITERIA.md`§8 |

**Epic total ~94h.** Mandatory payment-verification + idempotency + concurrency + security tests. **A1 pending.**

---

## `EPIC-11` Passenger  (~45h)

| Task | Title | What | Est h | Depends | Gate | Ref |
|---|---|---|---|---|---|---|
| `T-PASS-01` | Passenger flows wiring | register→verify→login→search→seats→info→pay→confirm→history; verified-before-booking. | 6 | `EPIC-01`,`EPIC-03`,`EPIC-06`,`EPIC-08`,`EPIC-10`,`EPIC-09`,`EPIC-02` | A6,A9,C-4 | `USER-JOURNEY`§1/§2; `AC-PASSENGER-01..03` |
| `T-PASS-02` | Own bookings + honest status + no fake ticket + `U7` | own only newest; real status; `MANUAL_REVIEW`; no cancel/refund; empty; 404 others. | 5 | `EPIC-08`,`T-RBAC-*` | U7,U1,AR-7 | `USER-JOURNEY`§2.6/§2.7; `AC-PASSENGER-04`,`AC-BOOKING-12` |
| `T-PASS-03` | Passenger payment honest states | success; failed+retry; cancelled(+verify+owner; no `CANCELLED`); closed→pending; expired; seat taken; `MANUAL_REVIEW`; duplicate; gateway unreachable; email-fail; no fake. | 4 | `EPIC-10`,`EPIC-09`,`EPIC-08` | U8,API-C2,C-4 | `USER-JOURNEY`§2.5/2.6; `AC-PASSENGER-07`,`AC-PAY-*` |
| `T-PASS-04` | No per-seat invented fields + `A6` pending | per-seat info; one `passengerName` PROPOSED; no age/gender/ID; no extras. | 3 | `EPIC-06`,`EPIC-08` | A6 PENDING | `USER-JOURNEY`§2.4; `design.md`A6; `AC-SEATSEL-07`,`AC-PASSENGER-*` |
| `T-PASS-05` | `A1/A5/A10/U1/U6/U7/U8` pending reconciliation | no hardcode; no invented. | 2 | — | A1,A5,A10,U1,U6,U7,U8 PENDING | `docs/ACCEPTANCE-CRITERIA.md` |
| `T-PASS-06` | Passenger authorization + no non-goals | no operator/admin; no cross-user; no fare/capacity; no client price; no cancel/refund/waitlist/seat-class/per-person; verified-booking. | 4 | `EPIC-02`,`EPIC-08` | — | `requirements.md`§Roles+Out of scope; `AC-PASSENGER-05/06/08`,`AC-ROLE-06` |
| `T-PASS-07` | Passenger tests | journey; verified; history; honest; ownership; no cancel/refund; no invented. | 6 | `T-PASS-*` | — | `AGENTS.md`§8; `AC-PASSENGER-*` |

**Epic total ~30h.**

---

## `EPIC-12` Operator  (~70h)

| Task | Title | What | Est h | Depends | Gate | Ref |
|---|---|---|---|---|---|---|
| `T-OPER-01` | Operator login + dashboard scope + no invented aggregate | `operator`; own assigned; **no trains→empty "No trains are assigned to you yet. Contact an admin."**; no `/operator/dashboard` pinned; `C-2`. | 5 | `EPIC-01`,`EPIC-02`,`EPIC-04` | C-2 | `USER-JOURNEY`§3.1; `AC-OPERATOR-01`,`API.md`§11 |
| `T-OPER-02` | View own assigned trains | scoped; out-of-scope→404; no fare leak; no other operators. | 4 | `T-OPER-01`,`EPIC-04`,`T-RBAC-04` | A7 | `USER-JOURNEY`§3.2; `AC-OPERATOR-04` |
| `T-OPER-03` | Scope on every request + no escalation | `train.operatorId==caller`; 404 vs 403; admin-only→403; no client trust. | 4 | `T-RBAC-*`,`EPIC-05`,`EPIC-06` | — | `ARCHITECTURE`§5; `AC-OPERATOR-02`,`AC-ROLE-10` |
| `T-OPER-04` | Manage own departures (`EPIC-05`) | create/edit own; `U3`; `U2/AR-8`; no cancellation; no capacity/fare; no `CANCELLED`. | 8 | `EPIC-05`,`T-OPER-03` | U3,U2,AR-8,API-C1 | `USER-JOURNEY`§3.3; `AC-OPERATOR-05`,`AC-TRAIN-10/11`; `ARCHITECTURE`§8 |
| `T-OPER-05` | Operator train create/edit — `U3` pending; baseline read-own | `U3`; train edits admin; no invented. | 4 | `EPIC-04`,`T-OPER-03` | U3 PENDING | `design.md`§4; `AC-OPERATOR-06` |
| `T-OPER-06` | No fare read/set; no user mgmt; no payments; no other trains; no capacity; no cancellation; no refund | `AC-OPERATOR-03/09`. | 4 | `T-RBAC-*` | — | `requirements.md`§Roles/finalized#8; `USER-JOURNEY`§3.3/3.4; `ARCHITECTURE`§6 |
| `T-OPER-07` | Block/unblock unsold (`EPIC-06`) | atomic `bookingId==null`; sold can't; `A8`; `U3`; no capacity. | 5 | `EPIC-06`,`T-OPER-03` | A8,U3 PENDING | `USER-JOURNEY`§3.4; `AC-OPERATOR-07`,`AC-SEATSEL-09`; `ARCHITECTURE`§8 |
| `T-OPER-08` | Operator manifest own read-only `A12` pending | seat+name; no fare; no PII; no edits. | 4 | `EPIC-08`,`T-OPER-03` | A12 PENDING | `design.md`§4; `USER-JOURNEY`§3.4; `AC-OPERATOR-08` |
| `T-OPER-09` | Operator provisioning `U4`/`A7` pending + `A13` not built + `C-2` | admin assigns; no invented; no departure cancellation. | 3 | `EPIC-13`,`T-RBAC-*` | U4,A7,A13,C-2 PENDING | `ARCHITECTURE`§6; `design.md`A7/A13; `AC-OPERATOR-*`,`C-2` |
| `T-OPER-10` | Operator tests | scope; no-fare; no-user-mgmt; no-other; no-capacity; no-cancel; no-payments; `U3/U2/AR-8/A8/A12` flagged; no invented. | 8 | `T-OPER-*` | — | `AGENTS.md`§8 (authorization); `AC-OPERATOR-*` |
| `T-OPER-11` | `U3/U2/AR-8/U4/A7/A8/A12/A13/C-2/API-C1` pending capture | no invented. | 3 | — | PENDING-GATE | `docs/ACCEPTANCE-CRITERIA.md`; `API.md`§11 |

**Epic total ~52h.**

---

## `EPIC-13` Admin  (~90h)

| Task | Title | What | Est h | Depends | Gate | Ref |
|---|---|---|---|---|---|---|
| `T-ADM-01` | Admin login + dashboard no invented aggregate + `C-2` | `admin`; full; no `/admin/dashboard` pinned; `A11` no public. | 4 | `EPIC-01`,`EPIC-02` | A11,C-2 | `USER-JOURNEY`§4.1; `AC-ADMIN-01`,`API.md`§12 |
| `T-ADM-02` | `GET /api/users` + `PATCH /api/users/:id/role` | paginated; `U6/U7`; enum lowercase; invalid rejected; immediate; `passwordHash` never; no secret. | 6 | `EPIC-02`,`T-RBAC-*` | U4,U6,U7 | `design.md`§4; `AC-ADMIN-02`,`USER-JOURNEY`§4.2 |
| `T-ADM-03` | Operator provisioning `U4` + `A7` + `A11` | `POST /trains/:id/operator`; role promote; **operator create vs promote `U4`; first admin `A11` no public; `A7`.** | 5 | `EPIC-02`,`EPIC-04`,`T-ADM-02` | U4,A7,A11 PENDING | `AC-ADMIN-03`,`ARCHITECTURE`§6/§12 |
| `T-ADM-04` | Removing last admin — pending no rule | not asserted; must decide. | 2 | `T-ADM-02` | removing-last-admin PENDING | `USER-JOURNEY`§4.2; `DATABASE.md`§25; `AC-ADMIN-02` |
| `T-ADM-05` | Admin routes+trains+fares full (`EPIC-04`) | no operator fare; no invented; `C-1`; `API-C6`; no `stations`. | 5 | `EPIC-04`,`T-ADM-01` | A1,U6,C-1 | `AC-ADMIN-04`,`design.md`§4; `API-C6` |
| `T-ADM-06` | Admin schedules full (`EPIC-05`) | `U2/AR-8`,`A13`,`A4`,`A8`,`A12`; no cancellation; no capacity. | 4 | `EPIC-05`,`T-ADM-01` | U2,AR-8,A13,A4,A8,A12 | `AC-ADMIN-05`,`USER-JOURNEY`§4.4 |
| `T-ADM-07` | Monitor bookings + payments read-only | `U6/U7`; exact admin paths NOT PINNED; no `/admin/*`; `MANUAL_REVIEW` flagged; provider-unavailable no guessing; `PENDING`/`INITIATED`/`PAID` display wording `C-5`; no invented. | 8 | `EPIC-08`,`EPIC-10`,`T-ADM-01`,`T-RBAC-*` | U6,U7,C-5,admin-paths PENDING | `USER-JOURNEY`§4.5; `ARCHITECTURE`§6; `AC-ADMIN-06`,`API.md`§13; `DATABASE.md` |
| `T-ADM-08` | `MANUAL_REVIEW` admin view + `U5` pending no in-app action | `status=MANUAL_REVIEW`; paid-not-confirmable; no auto confirm/refund; manual outside; no `resolved*`; no endpoint; `U5`. | 5 | `T-ADM-07`,`EPIC-10`,`EPIC-08` | U5 PENDING | `USER-JOURNEY`U5/§4.5; `DATABASE.md`§22; `AC-ADMIN-07`,`API-C4`; `requirements.md` |
| `T-ADM-09` | No cancellation/refund/dashboard + no invented admin endpoints + no arbitrary writes + no leaks | no `CANCELLED/REFUNDED`; no `/admin/*`; no secret/PII; no `MANUAL_REVIEW` auto-resolution; no manual refund in-app. | 4 | — | — | `requirements.md`§Out of scope; `AGENTS.md`§0/§7; `AC-ADMIN-08`,`API.md`§23 |
| `T-ADM-10` | Admin pending capture `U4/A11/A7`+last-admin,`U5`,`U6/U7`,`U2`,`A*`,admin-paths | no invented. | 3 | — | PENDING-GATE | `docs/ACCEPTANCE-CRITERIA.md`; `API.md`§12/§13/§21 |
| `T-ADM-11` | Admin tests | users/roles; operator assign; no fare-operator; no cancellation/refund; `MANUAL_REVIEW`; no secret; scope; `U*` flagged. | 8 | `T-ADM-*` | — | `AGENTS.md`§8 (authorization); `AC-ADMIN-*` |
| `T-ADM-12` | `C-5` payment display `PENDING`/`INITIATED`/`PAID` wording (pending) + no stored `PENDING`. | `C-5`. | 2 | `EPIC-10` | C-5 | `USER-JOURNEY`§4.5; `DATABASE.md`C-5; `API-C2` |

**Epic total ~56h.**

---

## Consistency & totals

- **Grand total estimated engineering effort.** Task-level sum across all epics = **~833h** (~104 person-days at 8h/day; ~21 work-weeks single engineer). Realistic delivery requires parallelization (`PROJECT-TIMELINE.md`) and confirming pending gates; **not a commitment**; excludes pending-decision resolution, external onboarding, docs, hardening, production release.
- **Order.** `DEPENDENCIES.md`; `PROJECT-TIMELINE.md`. `T-*-tests` tasks run throughout; critical-path mandatory tests on `HOLD`,`BOOK`,`PAY`,`SEAT`,`RBAC`,`TRAIN-pricing`. 
- **No invented.** `PENDING-GATE` tasks are `0h/not built` or pause; no cancellation/refund/waitlist/seat-class/capacity/fare-operator; no new collection/endpoint/state/role; no recurring; no stations; no schedules collection; no seats collection; no `seat_holds`; no `notifications`; no `rate_limits`; no `password_reset_tokens`; no `MANUAL_REVIEW` extras; no auto-refund; no `CANCELLED`/`REFUNDED`. 
- **Report.** Pending list `docs/ACCEPTANCE-CRITERIA.md`; contradictions `docs/DATABASE.md`§24, `docs/API.md`§22.
