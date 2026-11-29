# Dependencies — MVP

Status: **planning document**. No application code; nothing implemented; pending not assumed. `EPICS.md`, `TASK-BREAKDOWN.md`, `MILESTONES.md`, `PROJECT-TIMELINE.md`. `AGENTS.md`. No invented rule.

**Ordering rules.** Hard prerequisite = must complete first. "Pending gate" = confirm before affected implementation (`docs/design.md`§1; `docs/USER-JOURNEY.md`§6; `docs/ARCHITECTURE.md`§0/§14; `docs/DATABASE.md`§24–25; `docs/API.md`§21–22; `docs/ACCEPTANCE-CRITERIA.md`; `AGENTS.md`§3/§11). Only **A2+A3 resolved**. 

---

## 1. Epic-level dependency graph

```
EPIC-00 Foundation ────────────────────────────────────────────────────────┐
   │                                                                        │
   ├─► EPIC-01 Authentication ──► EPIC-02 RBAC ───────────────────────────┤
   │        │                          │                                    │
   │        │   (verification email)───┼──► EPIC-09 Email ◄───────────────┤
   │        ▼                          ▼                                    │
   │   EPIC-04 Train/Route/Fare ──► EPIC-05 Schedule/Departure ──┐        │
   │        │   (admin; operator scope needs EPIC-02)             │        │
   │        ▼                                                     ▼        │
   │   EPIC-06 Seat Selection/Availability ◄──────────────────────┘        │
   │        │   (needs EPIC-05 seats + EPIC-02 scope)                      │
   │        ▼                                                              │
   │   EPIC-07 10-min Seat Hold ──(needs EPIC-06 + EPIC-05 + EPIC-08 insert)│
   │        │   (atomic claim; lazy; no cron)                              │
   │        ▼                                                              │
   │   EPIC-08 Booking ──(needs EPIC-01 verified + EPIC-02 + EPIC-04 fare   │
   │        │             + EPIC-06 + EPIC-07; hands pending booking +     │
   │        │             seats-held to EPIC-10)                           │
   │        ▼                                                              │
   │   EPIC-10 SSLCommerz Payment ──(needs EPIC-08 + EPIC-07 + EPIC-00 +   │
   │        │                        sandbox; triggers EPIC-09)            │
   │        │   PAID-first → CONFIRMED; PAYMENT_FAILED; MANUAL_REVIEW      │
   │        ▼                                                              │
   │   EPIC-09 Email (CONFIRMED/MANUAL_REVIEW triggers need EPIC-08/10)    │
   │                                                                        │
   ├─► EPIC-03 Train Search ◄── EPIC-04 + EPIC-05 + EPIC-06 + EPIC-07      │
   │                                                                        │
   ├─► EPIC-11 Passenger ◄── EPIC-01/02/03/06/08/09/10                      │
   ├─► EPIC-12 Operator ◄── EPIC-01/02/04/05/06 + EPIC-08(scope/manifest)  │
   └─► EPIC-13 Admin     ◄── EPIC-01/02/04/05/06/08/10                     │
                                                                            │
EPIC-09 Email ◄── EPIC-00 + EPIC-01 (verification) + EPIC-08 + EPIC-10 ─────┘
```

---

## 2. Hard prerequisites per epic

| Epic | Requires first | Notes |
|---|---|---|
| `EPIC-00` | confirmed stack + relevant `AD-*`/`AR-*` + `A1`/`A11`/`U4` confirmation for adopted parts | no feature before foundation. |
| `EPIC-01` | `EPIC-00`; `EPIC-09` for verification email send (account still created if send fails) | `C-4`; `A9` not built. |
| `EPIC-02` | `EPIC-00`,`EPIC-01`; `EPIC-04`/`EPIC-05` for operator scope resolution | read live; no trust. |
| `EPIC-03` | `EPIC-00`,`EPIC-02`,`EPIC-04`,`EPIC-05`,`EPIC-06`,`EPIC-07` | seat state + fare + lazy. |
| `EPIC-04` | `EPIC-00`,`EPIC-01`,`EPIC-02` | `U3`,`U4`,`A7`,`A1`. |
| `EPIC-05` | `EPIC-00`,`EPIC-02`,`EPIC-04` | `U2`,`U3`,`AR-8`,`A4`,`A10`,`A13`. |
| `EPIC-06` | `EPIC-00`,`EPIC-05`,`EPIC-02`,`EPIC-07`(for sold/held correctness) | `A5`,`A6`,`A8`. |
| `EPIC-07` | `EPIC-00`,`EPIC-05`,`EPIC-06`,`EPIC-08`(booking insert) + ordering | **A2 resolved**; no cron. |
| `EPIC-08` | `EPIC-01`,`EPIC-02`,`EPIC-04`,`EPIC-06`,`EPIC-07`,`EPIC-09`,`EPIC-10`(payment init + `PAID`-first) | `A1`,`A5`,`A6`,`U1`,`U5`,`U7`,`AR-7`. |
| `EPIC-10` | `EPIC-08`,`EPIC-07`,`EPIC-00`,`EPIC-09`, provider sandbox + server-side verification + replaceable interface | **A3 resolved**; `A1`,`AD-7`,`AD-8`. no trust. |
| `EPIC-09` | `EPIC-00`,`EPIC-01`,`EPIC-08`,`EPIC-10`, Resend + verified domain | no rollback. |
| `EPIC-11` | `EPIC-01`,`EPIC-02`,`EPIC-03`,`EPIC-06`,`EPIC-08`,`EPIC-09`,`EPIC-10` | passenger no non-goals. |
| `EPIC-12` | `EPIC-01`,`EPIC-02`,`EPIC-04`,`EPIC-05`,`EPIC-06`,`EPIC-08`(manifest scope) | `U3`,`U2`,`AR-8`,`U4`,`A7`,`A8`,`A12`,`A13`. |
| `EPIC-13` | `EPIC-01`,`EPIC-02`,`EPIC-04`,`EPIC-05`,`EPIC-06`,`EPIC-08`,`EPIC-10` | `U4`,`A11`,`A7`,last-admin,`U5`,`U6`,`U7`,`U2`,`AR-8`. |

---

## 3. Cross-cutting prerequisites (apply to all feature epics)

- **`EPIC-00` first:** schemas/enums/validation/error envelope/auth middleware shells/provider interface/Resend wrapper/test scaffold/indexes. 
- **Server-only authority** before any feature writes (no client price/status/seat/identity; `AGENTS.md`§7). 
- **`EPIC-02` RBAC + scope + ownership** before protected routes. 
- **Lazy-expiry (`EPIC-07`)** before availability reads/claims/payment confirm/`GET /bookings/:id`/`POST /bookings/:id/payments`. **Release before claim** (can't join `bookings` in `arrayFilter`). 
- **Payment `PAID`-first + conditional confirm** in `EPIC-10` coordinated with `EPIC-07`/`EPIC-08`. 
- **`confirmationEmailSentAt`** `EPIC-09` after `CONFIRMED`. 
- **No multi-doc transaction required**; ordering + atomic + idempotency + `MANUAL_REVIEW`. 
- **No cancellation/refund/waitlist/seat-class/capacity/fare-operator.** 

---

## 4. Task-level dependencies (representative critical chains; full table `TASK-BREAKDOWN.md`)

**Foundation chain:** `T-FND-01→02→03→04→05→06`, `T-FND-07/08`, `T-FND-09`, `T-FND-10`, `T-FND-11`, `T-FND-12`, `T-FND-13`.

**Auth chain:** `T-FND-*→T-AUTH-01→T-AUTH-02→T-AUTH-03(+T-EMAIL-01)`, `T-AUTH-02→T-AUTH-04/05`, `T-AUTH-01→T-AUTH-06→T-AUTH-07→T-AUTH-08→{T-AUTH-09,T-AUTH-10,T-AUTH-11,T-RBAC-*}`, `T-FND-09→T-AUTH-12/13`. `T-AUTH-14 A9` not built.

**RBAC chain:** `T-AUTH-08→T-RBAC-02→{T-RBAC-03,T-RBAC-04(EPIC-04/05),T-RBAC-05,T-RBAC-06/07,T-RBAC-08(EPIC-04/13),T-RBAC-10}`.

**Catalog chain:** `EPIC-02→T-TRAIN-01→{T-TRAIN-02→T-TRAIN-03/04/05}`, `→T-TRAIN-06→T-TRAIN-07`, `T-TRAIN-06→T-TRAIN-08→T-TRAIN-09(EPIC-08)`, `T-TRAIN-08→T-TRAIN-10`. No fare operator.

**Schedule chain:** `EPIC-04→T-SCHED-01`, `→T-SCHED-02→{T-SCHED-03/04,T-SCHED-05}`, `→T-SCHED-06`, `T-SCHED-07 A13` not built. **U2/AR-8 guard.**

**Seat chain:** `T-SCHED-05→T-SEAT-01→T-SEAT-02`, `→T-SEAT-03(EPIC-04)`, `T-SEAT-02→T-SEAT-04`, `T-SEAT-01→T-SEAT-06→T-SEAT-07`, `EPIC-07→T-SEAT-05`, `EPIC-08→T-SEAT-11`. 

**Hold chain:** `EPIC-08+EPIC-05→T-HOLD-01`, `T-SEAT-02+EPIC-05+EPIC-08→T-HOLD-02→T-HOLD-03`, `T-HOLD-02+EPIC-10→T-HOLD-04`, `T-HOLD-01+EPIC-08→T-HOLD-05→T-HOLD-06→T-HOLD-07(+EPIC-03+EPIC-10+EPIC-08)`, `T-HOLD-06+EPIC-10→T-HOLD-09`, `+T-HOLD-05/06→T-HOLD-10`, `EPIC-10+EPIC-07+EPIC-08+EPIC-09→T-HOLD-12`. 

**Booking chain:** `EPIC-01+02+04+06+07+10+09→T-BOOK-01`, `T-FND-07→T-BOOK-02`, `EPIC-04→T-BOOK-03`, `T-FND-05→T-BOOK-04→T-BOOK-05`, `+EPIC-07+EPIC-10→T-BOOK-06`, `→T-BOOK-07/08`, `+EPIC-09→T-BOOK-09`, `T-BOOK-04+T-RBAC-*+EPIC-07→T-BOOK-10→T-BOOK-11`, `+EPIC-10+EPIC-07→T-BOOK-12`, `T-HOLD-02+EPIC-10+T-BOOK-01→T-BOOK-14`, `+EPIC-07+EPIC-10+EPIC-09→T-BOOK-16`. 

**Payment chain:** `EPIC-00+EPIC-08→T-PAY-01`, `T-FND-05+EPIC-08→T-PAY-02→T-PAY-03→T-PAY-04`, `T-PAY-03+T-PAY-01+EPIC-07+EPIC-09→T-PAY-05→{T-PAY-06(EPIC-09),T-PAY-07(EPIC-07+T-RBAC-*),T-PAY-08(EPIC-08+EPIC-07)}`, `T-PAY-08+EPIC-07+EPIC-09+T-BOOK-09→T-PAY-10`, `+T-PAY-03+EPIC-07→T-PAY-11`, `+EPIC-04+EPIC-08→T-PAY-12`, `+EPIC-07+EPIC-08+EPIC-09→T-PAY-16`. 

**Email chain:** `EPIC-00→T-EMAIL-01`, `+T-AUTH-02+EPIC-01→T-EMAIL-02`, `+T-EMAIL-01→T-EMAIL-06`, `EPIC-08+EPIC-10+T-EMAIL-01+EPIC-02→T-EMAIL-03→T-EMAIL-04`, `+EPIC-10→T-EMAIL-05`. `T-EMAIL-07 A9` not built. 

**Passenger chain:** `EPIC-01+02+03+06+08+10+09→T-PASS-01`, `+EPIC-08+T-RBAC-*→T-PASS-02`, `+EPIC-10+EPIC-09+EPIC-08→T-PASS-03`, `+EPIC-06+EPIC-08→T-PASS-04`, `+EPIC-02+EPIC-08→T-PASS-06→T-PASS-07`. 

**Operator chain:** `EPIC-01+02+04→T-OPER-01→{T-OPER-02(EPIC-04+T-RBAC-04),T-OPER-03}`, `+T-OPER-03→{T-OPER-04(EPIC-05),T-OPER-05(EPIC-04),T-OPER-06,T-OPER-07(EPIC-06),T-OPER-08(EPIC-08)}`, `+EPIC-13+T-RBAC-*→T-OPER-09`, `→T-OPER-10`. 

**Admin chain:** `EPIC-01+02→T-ADM-01`, `+T-RBAC-*→T-ADM-02→{T-ADM-03(EPIC-02+EPIC-04),T-ADM-04}`, `+T-ADM-01→T-ADM-05(EPIC-04)`, `→T-ADM-06(EPIC-05)`, `+EPIC-08+EPIC-10+T-RBAC-*→T-ADM-07→T-ADM-08`, `→T-ADM-11`. 

---

## 5. External dependencies

| External | Required for | Notes / approval |
|---|---|---|
| **Node.js + TypeScript** | runtime/build | confirmed `ARCHITECTURE.md`§0. |
| **Next.js + Tailwind + shadcn/ui** | web | confirmed; no DB access from web; no secrets; UX-only guards. |
| **Express** | API | confirmed; Vercel function; no `listen` prod. |
| **pnpm workspace** | monorepo | `AD-1` **proposed, pending**. |
| **MongoDB Atlas + Mongoose** | DB | confirmed #7; replica set (txn optional, **not required**); `syncIndexes()`; no client access; least privilege. **no destructive op without `AGENTS.md`§11.** |
| **SSLCommerz sandbox** | payments | confirmed sandbox first; **server-side verification; replaceable provider `AD-7` pending**; sandbox creds; **no live payments without `AGENTS.md`§11.** |
| **Resend** | email | confirmed; backend-only; verified domain SPF/DKIM + no-reply operational; **no real emails to users without `AGENTS.md`§11.** |
| **Vercel** | deploy | confirmed; **no production change without `AGENTS.md`§11.** `AR-1`,`AR-3`. |
| **Zod** | validation | `AD-10` **proposed, pending**. |
| **bcryptjs / Argon2id** | hashing | `AD-15`/`AR-5` **proposed, pending**; no add w/o approval. |
| **Test runner** | tests | not defined; `AGENTS.md`§10. no add w/o `AGENTS.md`§11. |

**No Redis; no queues; no Kafka; no cron; no real-time; no microservices.** No new provider. 

---

## 6. Pending-decision gates (block affected implementation; confirm before building; no guessing)

**Only A2 + A3 resolved.** 

- **Business `A*`** (`docs/design.md`§1): **A1** currency+money (integer-minor+`currency` confirmed; value not; BDT+poisha PROPOSED); **A4** concrete vs recurring (concrete PROPOSED); **A5** seat numbering (cap-100 binding; 1–100 PROPOSED); **A6** per-seat fields (one `passengerName` PROPOSED; no age/gender/ID); **A7** one operator/train; **A8** block/unblock-unsold; **A9** password reset (not built); **A10** timezone (UTC stored; display/search pending; Asia/Dhaka PROPOSED); **A11** first admin (seed/env; no public); **A12** operator manifest/passenger names; **A13** departure cancellation (not built). **A2/A3 resolved.**
- **Journey `U*`** (`docs/USER-JOURNEY.md`§6): **U1** ticket format + booking reference; **U2** edit/delete booked departure (+AR-8); **U3** operator CRUD; **U4** operator create vs promote; **U5** `MANUAL_REVIEW` resolution; **U6** search matching/filtering; **U7** booking-history coverage; **U8** post-payment landing; **removing last admin**. 
- **Architecture** `AD-1…AD-15`, `AR-1…AR-8` (notably `AR-2` rate limiting [429 pinned; mechanism pending; not claimed], `AR-4` lifetimes [7d/24h PROPOSED], `AR-5` hashing, `AR-6` email retry, `AR-7` booking ref, `AR-8` departure edits, `AR-1` domains/CORS/cookie, `AR-3` Atlas). 
- **Contradictions** `C-1,C-2,C-3,C-4,C-5,C-6,C-8,C-9,C-10,C-11,C-12,C-13,C-14,C-15,C-16,C-17,C-18` (`DATABASE.md`§24), `API-C1…API-C10` (`API.md`§22), `ARCHITECTURE.md`§1 `C-2/C-3/C-4`. **reported; not silently resolved; no invented.** Notably `C-2` role casing (lowercase wins); `API-C1` `PATCH/DELETE /departures` baseline vs `U2/AR-8` no-deletion + no-edit-after-booking; `C-5`/`API-C2` `PAYMENT_FAILED` naming + mapping; `C-6`/`API-C3` `MANUAL_REVIEW` phrasing + ordering; `C-3` UUID→ObjectId + `ARCHITECTURE` misattribution; `C-1`/`API-C6` `stations`/`schedules`/`seats` naming; `API-C7` `429` vs `AR-2`; `API-C8` `A9`; `API-C10` email no public; operator fare read; `C-4` unverified-login proposal. 
- **API-specific not pinned:** `FARE_NOT_SET`/`DUPLICATE_*`,`PAYMENT_FAILED` target + provider-mapping + co-occurrence,`PAYMENT_FAILED`-vs-`EXPIRED`,`MANUAL_REVIEW`-vs-failure ordering,`providerTxnId` scope + provider-side ids,`paymentRedirectUrl`,prior-`INITIATED`,`attemptNumber`,`meta`,CSRF/cookie name + AR-1,`PENDING`-display,`verifiedAt`/`paidAt`,`MANUAL_REVIEW` notif field + `U5`,resend-confirmation path,`MANUAL_REVIEW` no-endpoint,admin list paths/filters,DELETE-with-dependents,idempotency-key,`DUPLICATE_REQUEST` exact name,password strength,passenger-name max,route active/fare interactions,`stations`,recurring. 

**`AGENTS.md`§11 approval required before:** adding/removing dependencies; changing auth/payment provider; altering public API contract; any destructive DB op (drop/truncate/bulk delete/update/migration/backfill on real data); production change/deploy/release/flag; external service action (live payments, refunds, emails/SMS to real users, third-party account changes, production credentials); anything affecting existing bookings/money/customer data. **Sandbox/dry-run + show plan first.** 

---

## 7. Non-dependency invariants (always; no invented)

No cancellation; no automatic refunds; no refund dashboard; no `CANCELLED`/`REFUNDED`; no waitlist; no `WAITLISTED`; no seat classes/quotas; no per-person/per-booking caps; no capacity change; **max 100 seats fixed**; no fare editing by operator; no operator fare access; no operator user-mgmt; no operator other trains; no public admin; no invented admin/payment/email endpoints; no `stations`/`schedules`/`seats` collections; no `seat_holds`; no `notifications`/outbox; no `rate_limits`; no `password_reset_tokens`; no `MANUAL_REVIEW` extra; no `resolved*`; no PNR/QR; no auto-refund; no `MANUAL_REVIEW` auto-resolution; no arbitrary status writes; no client trust; no secret/PII/full-payment leakage; no read-then-write; no cron for holds; no TTL on booking holds; no recurring `A4`. 
