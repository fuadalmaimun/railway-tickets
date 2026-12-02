# Requirements — MVP

Status: approved scope. Source: product owner brief.
This document is the source of truth for **what** to build. `AGENTS.md` governs **how** to build it.

If this document and the code disagree, the document wins until it is explicitly updated.

## Goal

A simple railway ticket booking system: passengers search trains, book seats, pay online, and receive a confirmation email. Operators and admins manage the service. Deliberately smal
l scope — simple to medium complexity.

## In scope

| Area | MVP behavior |
|---|---|
| Accounts | Email/password registration, email verification, login, role-based access |
| Search | Find trains by route and travel date |
| Booking | Select a departure, choose specific seats, create a booking, pay, get confirmation |
| Payments | SSLCommerz sandbox, behind a replaceable provider interface |
| Email | Resend for verification and booking-confirmation email |
| Deployment | Simple deployment on Vercel |
| Admin/ops | Admin manages the platform; operators manage only their assigned trains |

## Roles

Three roles only:

- **passenger** — register, verify email, log in, search trains, select available seats, pay, and view their own bookings.
- **operator** — manage only the trains assigned to them: their schedules/departures and seat availability. No access to other operators' trains, to fares, or to user management.
- **admin** — full platform access: routes, trains, fares, departures, users and roles, and operator assignments.

Role permissions must be enforced server-side on every request. A user has exactly one role.

## Constraints

- **Max 100 seats per scheduled departure.** Fixed simplification; no dynamic capacity.
- **Specific seat selection.** Passengers choose exact available seat numbers; a seat can be sold at most once per departure.
- **No seat classes.** A single class of seat; no AC/sleeper/quota distinctions.
- **No per-person ticket limit.** A passenger may book any number of seats, subject only to availability.
- **No cancellation, no automatic refunds, no refund dashboard, no waitlist.**
- Keep the design and code simple. Prefer the smallest solution that is correct.

## Out of scope — do not implement

The following are explicitly excluded from the MVP. Do not add them, scaffold them, or leave hooks for them without explicit approval:

- Ticket cancellation
- Automatic refunds, refund workflows, or a refund dashboard (manual refunds happen outside the app)
- Waitlists or queueing
- Seat classes, quotas, or fare classes
- Per-person or per-booking ticket caps
- Loyalty, discounts, promo codes
- Multi-leg / connecting journeys
- Mobile apps, offline mode, real-time seat maps

## Finalized decisions

Approved by the product owner. These are binding.

| # | Area | Decision |
|---|---|---|
| 1 | Fare model | Admin sets one fare per train route. The server computes the booking total; the fare is snapshotted onto the booking. |
| 2 | Seat capacity | Maximum 100 seats per scheduled departure. |
| 3 | Seat selection | Passengers select specific available seat numbers. Duplicate bookings for the same seat and departure are prevented in the database. |
| 4 | Payment | SSLCommerz sandbox initially, behind a provider interface so it can be replaced. Payment status is verified server-side. |
| 5 | Email | Resend for transactional email: verification and booking confirmation. |
| 6 | Authentication | Email/password with mandatory email verification. Passwords are hashed; sessions are server-issued. |
| 7 | Database | MongoDB Atlas with Mongoose ODM. |
| 8 | Permissions | Operators manage only their assigned trains, schedules/departures, and seat availability. Admin has full platform access. |
| 9 | Seat hold | Seats are reserved atomically when a booking is created and held for **10 minutes**. Expired holds are released lazily; no cron job. |
| 10 | Paid after expiry | If payment verifies after the hold expired and the seat is unavailable, the booking becomes `MANUAL_REVIEW`; the passenger is notified; no alternative seat is assigned; no automatic refund. |

## Remaining ambiguities

Some implementation-level questions are still open (currency, seat numbering, passenger details, and others). They are listed with proposed defaults in `docs/design.md` §1. **Do not assume answers** — confirm before implementing the affected behavior. A2 and A3 are resolved: 10-minute hold; `MANUAL_REVIEW` after expiry.

## Booking rules (only what is specified)

- A booking belongs to one scheduled departure and one or more specific seats.
- A seat can be booked at most once per departure, enforced by the database.
- A departure has at most 100 seats.
- The fare is per route and set by an admin. The total is `fare × seat count`, computed server-side; any client-supplied amount is ignored.
- The fare in effect at booking time is snapshotted; later fare changes do not alter existing bookings.
- A booking is confirmed only after the server verifies payment with SSLCommerz and the seat hold is still active.
- Seats are reserved atomically when the booking is created and held for **10 minutes**. Expired holds are released lazily; no cron job is used.
- If payment is verified after the hold expired and the seat is unavailable, the booking becomes `MANUAL_REVIEW`. The passenger is notified, no alternative seat is assigned, and there is no automatic refund.
- There are no cancellation paths. Automatic refunds and a refund dashboard are out of scope; any manual refund happens outside the application.

Anything not listed above is unspecified. Ask before implementing it.
P