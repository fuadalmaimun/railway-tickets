# User Journey — MVP

Status: **documentation only**. No application code exists.
Companion to `docs/requirements.md` (scope) and `docs/design.md` (model, API, open questions).

This document describes what each role does, step by step, and what happens when things go wrong.

**How to read the labels**

- **Specified** — approved in `docs/requirements.md`.
- **Design proposal** — described in `docs/design.md` but **not yet approved**.
- **Pending** — an open question. Do not build it as if it were decided.

Anything marked *Pending* must be confirmed before implementation.

---

## 0. Roles at a glance

| Role | Can do | Cannot do |
|---|---|---|
| **Passenger** | Register, verify email, log in, search departures, view seats, select seats, enter passenger names, pay, view confirmation/ticket, view own booking history | Access operator/admin pages, see other passengers' bookings, change prices, cancel or refund |
| **Operator** | Log in, view trains assigned to them, manage departures for those trains, block/unblock unsold seats | See other operators' trains, set fares, manage users, change capacity |
| **Admin** | Manage users and operator assignments, routes, trains, fares, departures, and monitor bookings/payments | — (full platform access) |

Role is checked on the **server** for every request. Hiding a button in the UI is not access control.

---

## 1. Authentication and access (all roles)

### 1.1 Registration (passenger)

1. Visitor opens **Register**.
2. Enters full name, email, and password.
3. Submits the form.
4. Server validates the input and creates an **unverified** passenger account.
5. Server sends a verification email through Resend.
6. Visitor sees: *"Check your email to verify your account."*

**States**

| State | What the user sees | What the system does |
|---|---|---|
| Success | "Check your email" screen | Account created, verification email sent |
| Invalid input | Field-level errors (missing/invalid email, weak password) | Nothing saved |
| Email already registered | "This email is already registered" | No duplicate account |
| Email delivery fails | "Account created, but we could not send the email. Try resending." | Account exists; resend available |

### 1.2 Email verification

1. User opens the link in the email.
2. The app sends the token to the server.
3. Server validates the token: exists, not used, not expired.
4. Account becomes verified.

**States**

| State | What the user sees | What the system does |
|---|---|---|
| Success | "Email verified. You can now book." | `emailVerifiedAt` set |
| Expired link | "This link has expired" + **Resend verification** | No change |
| Already used | "This email is already verified" + **Log in** | No change |
| Invalid token | "Invalid verification link" | No change |
| Resend requested too often | "Please wait before requesting another email" | Rate-limited |

Verification is **mandatory before booking** (approved). Whether an unverified user may log in is a design proposal: *yes, but booking is blocked* (design §3).

### 1.3 Login

1. User opens **Login**.
2. Enters email and password.
3. Server verifies the credentials and issues a session cookie.
4. User is redirected by role:
   - passenger → search / home
   - operator → operator dashboard
   - admin → admin dashboard

**States**

| State | What the user sees | What the system does |
|---|---|---|
| Success | Role-appropriate home page | Session cookie set |
| Wrong email or password | "Invalid email or password" (same message for both) | No session |
| Unverified account | "Verify your email to continue" + resend link | Session may be allowed, booking blocked |
| Too many attempts | "Too many attempts. Try again later." | Rate-limited |
| Server error | "Something went wrong. Try again." | No session |

### 1.4 Session and role-based access

- Every protected page and API call requires a valid session.
- The server checks the role and, for operators, the **train scope** on every request.
- Session expired or missing → redirect to **Login**, then return to the intended page.

| Situation | What the user sees |
|---|---|
| Passenger opens an operator/admin URL | **403 Forbidden** page |
| Operator opens another operator's train or departure | **404 Not Found** (resource hidden by scope) |
| Operator opens an admin-only page | **403 Forbidden** |
| Admin opens any page | Allowed |
| Session expired | Redirect to login |

### 1.5 Logout

1. User clicks **Logout**.
2. Server clears the session.
3. User is returned to the public home page.
4. Back button does not restore a protected page.

---

## 2. Passenger journey

**Happy path at a glance:** register → verify → log in → search → view seats → select seats → enter names → pay → confirmation/ticket → booking history.

### 2.1 Search trains

1. Passenger enters **source**, **destination**, and **travel date**.
2. Submits the search.
3. Server returns matching future departures with: train, route, departure date/time, fare, and free-seat count.
4. Passenger opens a departure to see details and seats.

**Rules that apply**

- Only future departures are shown (design proposal).
- Fare is per route and set by an admin (approved).
- Amounts are shown in the project currency — **Pending A1** (proposed: BDT).
- Departure times are displayed in **Asia/Dhaka** — **Pending A10**.
- Search matching rules (exact names, partial match, date required?) — **Pending U6**.

**States**

| State | What the user sees | What the system does |
|---|---|---|
| Results found | List of departures with fare and seats left | Read-only query |
| No results | "No trains found for this route and date" + edit-search link | Nothing invented; no nearby dates suggested |
| Missing/invalid input | Field errors; search not run | Validation only |
| Invalid date (past) | "Choose a future date" | Search rejected |
| Server error | "Could not load trains. Try again." | No partial/garbage results |

### 2.2 View train details and available seats

1. Passenger selects a departure.
2. Page shows train name/code, route, departure date/time, fare, and the seat map.
3. Each seat is shown as **available**, **sold**, or **blocked** (blocked by an operator — depends on **Pending A8**).
4. Sold and blocked seats cannot be selected.

**States**

| State | What the user sees | What the system does |
|---|---|---|
| Seats available | Seat map with selectable seats | Availability read from the server |
| All seats sold/blocked | "No seats available for this departure" + back to results | Continue disabled |
| Departure no longer exists | **404** page | — |
| Departure already departed | Not shown in search; direct link shows "This departure has passed" | Rejected |
| Availability changed since page load | See §2.4 conflict state | Server re-checks at booking |

Seat availability is **not real-time** (real-time seat maps are out of scope). The server re-checks at booking time.

### 2.3 Select seats

1. Passenger clicks one or more available seats.
2. Selected seats are highlighted; the running total updates from the **server-provided fare**.
3. Passenger clicks **Continue**.
4. If not logged in → redirect to login, then return to this departure.
5. If logged in but unverified → prompt to verify email; booking is blocked.

**Rules**

- Specific seat numbers are required (approved). Format — **Pending A5** (proposed: 1–100).
- A seat can be sold at most once per departure (approved).
- No per-person or per-booking limit (approved); only availability limits the count.
- No seat classes (approved).

**States**

| State | What the user sees | What the system does |
|---|---|---|
| Seats selected | Highlighted seats + total | Client shows server fare; no price editing |
| No seat selected | "Select at least one seat" | Continue disabled |
| More seats than available | Selection capped by available seats | Server would reject anyway |
| Not logged in | Login page, then return | Intended departure preserved |
| Email unverified | "Verify your email to book" + resend | Booking blocked |

### 2.4 Enter passenger information

1. For each selected seat, passenger enters the passenger information required for that seat. **Pending A6** — the proposed minimum is one name per seat.
2. Passenger reviews: departure, seats, names, total.
3. Passenger accepts and proceeds to payment.

**Pending A6** — the design proposes **one name per seat**, with no age, gender, or ID number. This is not approved. Do not add extra fields without confirmation.

**States**

| State | What the user sees | What the system does |
|---|---|---|
| All names filled | Review screen + **Pay** button | Nothing persisted yet |
| Missing name | "Enter a name for seat N" | Cannot continue |
| Name too long/invalid | Field error | Cannot continue |
| Seat taken while filling the form | "Seat N is no longer available" + refreshed seat map | No booking created |

### 2.5 Complete online payment

1. Passenger clicks **Pay**.
2. Server re-checks seat availability and recomputes the total from the route fare.
3. Server creates a **pending** booking and holds the selected seats for **10 minutes**.
4. Server starts an SSLCommerz sandbox payment and redirects the passenger to the gateway.
5. Passenger completes payment on SSLCommerz.
6. SSLCommerz returns the passenger to the app and notifies the server.
7. The server **verifies the payment with SSLCommerz** — it does not trust the return URL.
8. On verified payment while the hold is still active, the booking is **confirmed** and the confirmation email is sent.

**Rules**

- The client never supplies the price or payment status (approved).
- Seats are reserved atomically when the booking is created and held for **10 minutes** (confirmed). If the hold expires, seats are released lazily and the booking becomes `EXPIRED`; no cron job is used.
- If payment verifies after expiry and the seat is unavailable, the booking becomes `MANUAL_REVIEW`; the passenger is notified; no alternative seat is assigned; there is no automatic refund.
- Payment methods offered are whatever SSLCommerz provides; the app does not invent them.

**States**

| State | What the user sees | What the system does |
|---|---|---|
| Payment successful | Redirect to confirmation/ticket page | Booking `CONFIRMED`; email sent |
| Payment failed | "Payment failed. Your seats were not booked." + retry option | Booking `PAYMENT_FAILED`; seats released |
| Passenger cancels at the gateway | "Payment cancelled. Your seats were not booked." | Seats released |
| User closes the gateway | Booking stays pending until it expires | Seats released on expiry |
| Hold expired before payment | "Your booking expired. Please select seats again." | Booking `EXPIRED`; seats released lazily |
| Seat taken before the hold is created | "Those seats were just taken." + refreshed seat map | No booking / no charge |
| Payment verified after expiry | "Payment received. Your booking needs review." (no seat promised, no automatic refund) | Booking `MANUAL_REVIEW`; passenger notified; no alternative seat |
| Duplicate/retried callback | Same confirmation shown; no duplicate booking or email | Idempotent handling |
| Gateway unreachable | "Could not start payment. Try again." | No booking confirmed |

### 2.6 Receive booking confirmation and digital ticket

1. After verified payment with an active hold, passenger lands on the **confirmation** page. A `MANUAL_REVIEW` payment lands on a review page instead.
2. Resend sends a confirmation email to the account address.
3. Confirmation shows: booking ID, status, train, route, departure date/time, seat numbers, passenger names, total, currency.
4. Passenger can reopen the ticket later from booking history.

**Pending U1** — the **format** of the "digital ticket" is not specified: email only, downloadable PDF, QR code, or a human-readable booking reference (instead of a raw database ID). Do not invent a PNR or QR code.

**States**

| State | What the user sees | What the system does |
|---|---|---|
| Confirmed | Confirmation page + email | Booking `CONFIRMED` |
| Email delivery fails | "Booking confirmed, but the email could not be sent" + resend option | Booking remains confirmed; retry available |
| Email opened later | Ticket details in the email | — |
| Unconfirmed booking opened | Status shown honestly (`PENDING_PAYMENT`, `EXPIRED`, etc.), not presented as a ticket | No fake confirmation |
| Paid after expiry (`MANUAL_REVIEW`) | "Payment received. Your booking needs review." + no ticket | Review notice emailed; no seat assigned; no automatic refund |

### 2.7 View booking history

1. Passenger opens **My Bookings**.
2. Server returns only that passenger's bookings, newest first.
3. Passenger opens a booking to see details and current status.

**Pending U7** — whether history shows only confirmed bookings or all statuses (pending, expired, failed) is not specified. Design proposal: show all, clearly labelled.

**States**

| State | What the user sees | What the system does |
|---|---|---|
| Bookings exist | List with status and departure | Own bookings only |
| No bookings | "You have no bookings yet" + **Search trains** | Empty state, no error |
| Another user's booking ID | **404** | Hidden by ownership check |
| Booking expired/failed | Shown with its real status; no cancel/refund action | No cancellation flow |

---

## 3. Operator journey

Operators work only inside the trains assigned to them. Scope is enforced by the server.

### 3.1 Login

1. Operator logs in with email and password.
2. Server confirms the role is `OPERATOR`.
3. Operator lands on the **operator dashboard**.

| State | What the user sees |
|---|---|
| Success | Dashboard with assigned trains |
| Not an operator | **403 Forbidden** |
| No trains assigned | "No trains are assigned to you yet. Contact an admin." |

### 3.2 View assigned trains

1. Dashboard lists only trains where the operator is the assigned operator.
2. Operator opens a train to see its departures.

**States**

| State | What the user sees | What the system does |
|---|---|---|
| Trains assigned | List of trains | Scoped query |
| No trains | Empty state + contact admin | No error |
| Train assigned to someone else | **404** | Hidden by scope |

### 3.3 Manage assigned train schedules

1. Operator opens a train.
2. Operator creates or edits **departures** (date/time, route) for that train.
3. Operator can view upcoming and past departures.
4. Changes are validated and saved.

**Pending U2** — whether a departure with confirmed bookings may be edited or deleted is **not specified**. This is a critical gap: changing the time of a booked departure affects passengers. Do not allow it until decided.

**Pending U3** — exact create/edit/delete rights for operators are not fully specified; the design proposes CRUD limited to their own trains.

**States**

| State | What the user sees | What the system does |
|---|---|---|
| Departures exist | List with date/time, route, seats sold | Scoped read |
| No departures | "No departures yet" + **Create departure** | Empty state |
| Invalid schedule | Field errors | Nothing saved |
| Duplicate train + time | "A departure already exists at this time" | Rejected |
| Editing a booked departure | Blocked with an explanation — **Pending U2** | No silent change |
| Departure not theirs | **404** | Scope check |

Operators **cannot** set fares, change capacity (fixed at 100), or manage users (approved).

### 3.4 Manage seat availability

1. Operator opens a departure's seat map.
2. Operator selects an **unsold** seat and blocks it (e.g. maintenance).
3. Operator can unblock a blocked seat.
4. Sold seats cannot be blocked or changed.

**Pending A8** — the meaning of "manage seat availability" is proposed as block/unblock unsold seats. Confirm before building.

**States**

| State | What the user sees | What the system does |
|---|---|---|
| Block succeeds | Seat shown as **blocked** | Seat status `BLOCKED` |
| Unblock succeeds | Seat shown as **available** | Seat status `AVAILABLE` |
| Seat already sold | "This seat is already booked and cannot be blocked" | Rejected |
| Seat sold concurrently | Same rejection after re-check | Atomic check |
| Departure not theirs | **404** | Scope check |
| All seats sold | Seat map with no blockable seats | Read-only |

Operators may see a passenger manifest for their own departures — **Pending A12** (privacy decision).

---

## 4. Admin journey

Admin has full platform access. All actions are still validated server-side.

### 4.1 Login

1. Admin logs in with email and password.
2. Server confirms the role is `ADMIN`.
3. Admin lands on the **admin dashboard**.

| State | What the user sees |
|---|---|
| Success | Dashboard |
| Not an admin | **403 Forbidden** |
| No admin exists yet | First admin created by seed/env — **Pending A11**; no public admin signup |

### 4.2 Manage users and operators

1. Admin opens **Users**.
2. Admin searches/browses users.
3. Admin changes a user's role (passenger ↔ operator ↔ admin) or assigns an operator to a train.

**Pending U4** — whether admins create operator accounts directly or promote registered users is not specified.

**States**

| State | What the user sees | What the system does |
|---|---|---|
| Users exist | Paginated user list | Read |
| No users | "No users found" | Empty state |
| Role changed | Updated role on next request | Server enforces new role immediately |
| Invalid role change | Error message | Rejected |
| Removing the last admin | Blocked — **Pending** (no rule specified) | Must be decided before building |

### 4.3 Manage routes, trains, and fares

1. Admin creates/edits **routes** (origin, destination, active).
2. Admin creates/edits **trains** (code, name, assigned operator).
3. Admin sets **one fare per route**.
4. Fare changes apply to **new** bookings only; existing bookings keep their snapshotted fare (approved).

**States**

| State | What the user sees | What the system does |
|---|---|---|
| Route/train saved | Updated list | Persisted |
| Duplicate route | "This route already exists" | Rejected |
| Duplicate train code | "This train code is already used" | Rejected |
| Missing fare | Departures show "Fare not set"; booking blocked | No invented price |
| Invalid fare (zero/negative) | Field error | Rejected |
| Currency | **Pending A1** | Not hardcoded until confirmed |

### 4.4 Manage schedules (all trains)

Admin can do everything an operator can, for **any** train:

1. Create/edit departures.
2. View all departures.
3. Block/unblock unsold seats.
4. View manifests.

Same states as §3.3 and §3.4. Departure edit/delete after bookings — **Pending U2**.

### 4.5 Monitor bookings and payments

1. Admin opens **Bookings**.
2. Admin filters/browses bookings and opens one to see status, seats, passenger names, amount, and payment record.
3. Admin opens **Payments** to see provider transaction status.
4. Admin identifies `MANUAL_REVIEW` cases (paid but not confirmable).

**Pending U5** — the exact resolution actions for `MANUAL_REVIEW` (contact the passenger, arrange a manual refund outside the app, mark resolved) are **not specified**. The design only says an admin resolves it manually; automatic refunds remain out of scope.

**Pending U6/U7** — filtering rules for admin lists are not specified, and U7 leaves open which booking statuses are shown.

**States**

| State | What the user sees | What the system does |
|---|---|---|
| Bookings exist | List with status and amount | Read-only |
| No bookings | "No bookings yet" | Empty state |
| Payment pending | Shows `PENDING`/`INITIATED`, not "paid" | Truthful status |
| Payment verified | Shows `PAID` + confirmed booking | Server-verified only |
| Manual review | Flagged clearly with an explanation | No automatic confirm/refund |
| Provider data unavailable | "Payment status unavailable" | No guessing |

Admins **cannot** cancel bookings or issue refunds in the app; any manual refund happens outside the system.

---

## 5. Cross-cutting states

| Situation | Expected behavior |
|---|---|
| Not logged in, protected page | Redirect to login; return afterwards |
| Wrong role | **403 Forbidden** |
| Out-of-scope resource (operator) | **404 Not Found** |
| Another user's booking | **404 Not Found** |
| Validation error | Field-level messages; nothing saved |
| Rate limited | Clear message + retry later |
| Server error | Generic message; no stack traces or internal IDs |
| Network failure | Retry option; no false success |
| Double-click / repeated submit | One booking; no duplicate charge or seats |
| Stale seat map | Server re-checks; conflict message + refresh |
| Payment return URL tampered with | Server verifies with SSLCommerz; no confirmation from URL alone |

---

## 6. Pending decisions affecting these journeys

Existing ambiguities are in `docs/design.md` §1. The ones most visible to users:

| ID | Decision needed | Affects |
|---|---|---|
| A1 | Currency and money format | All prices and payment |
| A5 | Seat numbering format | Seat map and ticket |
| A6 | Passenger fields per seat | Passenger info step, ticket |
| A9 | Password reset in scope? | Login/recovery journey |
| A10 | Timezone for departures | Search and ticket |
| A12 | Operator access to passenger names | Operator manifest |

A2 and A3 are resolved: 10-minute hold; `MANUAL_REVIEW` with passenger notification and no alternative seat.

New, journey-specific gaps found while writing this document:

| ID | Decision needed | Why it matters |
|---|---|---|
| U1 | Digital ticket format and human-readable booking reference | Email only? PDF? QR? raw ID vs PNR |
| U2 | May a departure with confirmed bookings be edited or deleted? | Changing time/route after sale affects passengers |
| U3 | Exact operator CRUD rights on schedules | Create vs edit-only vs delete |
| U4 | Admin creates operators, or promotes registered users? | User-management flow |
| U5 | Admin actions for `MANUAL_REVIEW` payments | Money taken without a seat |
| U6 | Search matching and filter rules | Exact vs partial city names, date required |
| U7 | Booking-history status coverage | Show expired/failed bookings or confirmed only |
| U8 | Post-payment landing page | Booking detail vs ticket view |

None of these are decided. Do not implement a default without confirmation.

---

## 7. Explicitly out of scope

No journey includes, and no UI should offer:

- Ticket cancellation
- Refunds
- Waitlists
- Seat classes or quotas
- Per-person booking limits
- Fare editing by operators
- Changing the 100-seat capacity
