# AGENTS.md

Instructions for AI agents and contributors working on **railway-ticket-express**, a railway ticket booking system.

This file is a contract. If it conflicts with project documentation, stop and ask before proceeding.

## 0. Project context

Read these before any task, in order:

1. `docs/requirements.md` — approved scope, roles, constraints, finalized decisions.
2. `docs/USER-JOURNEY.md` — role journeys, success/failure/empty states, pending UX decisions.
3. `docs/ARCHITECTURE.md` — confirmed stack, system design, data model, deployment, security boundaries.
4. `docs/design.md` — API contract and business-flow notes. Its storage section (§2) and deployment notes (§5) are **superseded** by `ARCHITECTURE.md` (MongoDB, not PostgreSQL/Prisma).

Read as needed (companions, **not** new approval; pending items inside stay pending; they do not override 1–4):

- `docs/DATABASE.md` — MongoDB Atlas + Mongoose schema; pinned names/enums; contradictions §24; unresolved §25.
- `docs/API.md` — REST contract companion to `design.md` §4; pinned codes; unresolved §21; contradictions §22.
- `docs/openapi.yaml` — OpenAPI 3.1 mirror of `docs/API.md` (no application code).
- `docs/ACCEPTANCE-CRITERIA.md` — Given-When-Then acceptance criteria; pending register; non-goals.
- `docs/planning/` — `EPICS.md`, `TASK-BREAKDOWN.md`, `MILESTONES.md`, `PROJECT-TIMELINE.md`, `DEPENDENCIES.md`. **Planning only; estimates are not commitments; no rules added.**

Source-of-truth ordering: `docs/requirements.md` (what; binding) → `docs/USER-JOURNEY.md` → `docs/ARCHITECTURE.md` → `docs/design.md` §4 + `docs/DATABASE.md` + `docs/API.md`/`docs/openapi.yaml` → `docs/ACCEPTANCE-CRITERIA.md`. `AGENTS.md` governs **how**.

**Current state (verified).** Root structure includes `api/`, `web/`, `docs/`, `AGENTS.md`, `skills-lock.json`, `.agents/`, `.opencode/`. `api/` contains `package.json`, `package-lock.json`, installed `node_modules/`, and empty `src/api/{application,infrastructure,modules,platform}`; **no API source code**. `web/` is a Next.js 16 App Router app (its own git repo and `AGENTS.md`; read `web/AGENTS.md` and `web/node_modules/next/dist/docs/` before changing it) using Tailwind + shadcn/ui, better-auth, and MongoDB; it has public pages, auth, and a **role-gated preview** `/dashboard` (server-checked: admin sees every section, operator only trains and departures, passengers are denied; Users still uses mock data and there are no dashboard API calls yet). `docs/` contains only project documentation + `docs/planning/*` + `docs/design/*`. No root `package.json`; no `README`, no `apps/`, no root `src/`, no `packages/`, no CI, no root `.gitignore`. `web/` defines real `dev`/`build`/`lint`/`typecheck` scripts; `api/package.json` has only the npm-init placeholder `test` that exits `1`, not a test suite, and no `lint`/`typecheck`/`test`/`build`/`db:*`; per §10 say so instead of guessing. `docs/ARCHITECTURE.md` §12/§13 (monorepo `apps/web`+`apps/api`, scripts `dev/build/lint/typecheck/test/db:indexes/db:seed`, `pnpm`) is a **proposal** (`AD-1`, etc.), not yet scaffolded; do not treat those commands as existing; actual `api/`+`web/` structure does not change approved architecture.

Stack: Next.js + TypeScript, Express + TypeScript, MongoDB Atlas + Mongoose, Tailwind CSS + shadcn/ui, Vercel, SSLCommerz, Resend.

MVP in one line: passengers search departures, select specific seats, pay via SSLCommerz, and get a Resend confirmation email. Roles: `passenger`, `operator`, `admin`. Max 100 seats per scheduled departure, one seat class.

Hard non-goals: no cancellation, no automatic refunds, no refund dashboard, no waitlist, no seat classes, no per-person ticket limit. Do not implement, scaffold, or prepare for these.

Pending business decisions are listed in `docs/design.md` §1 and `docs/USER-JOURNEY.md` §6. Ask; never guess. (Also tracked, not decided: `docs/ARCHITECTURE.md` `AD-*` proposals + `AR-*` pending, `docs/DATABASE.md` §24–25, `docs/API.md` §21–22, `docs/ACCEPTANCE-CRITERIA.md` pending register; contradictions reported, not silently resolved. Only **A2 + A3** are resolved.)

## 1. Read before you work

- Read the relevant docs first: `README`, `docs/`, architecture and ADRs, requirements, domain/business rules, API contracts, schemas/migrations, and existing tests for the area you are touching. (Currently no `README`, no app code, no tests, no migrations; `docs/` is the source.)
- Read existing instruction files before working: `AGENTS.md` (this contract). No `CLAUDE.md`, `.cursor/rules`, `.cursorrules`, `.github/copilot-instructions.md`, or repo-local `opencode.json` currently exist; do not assume other rules.
- Read the code you are about to change, plus its callers and tests. Do not edit blind.
- If required documentation is missing, contradictory, or does not cover the task, ask. Do not fill gaps with assumptions.

## 2. Follow the approved design

- Implement only what the approved architecture, requirements, and business rules specify.
- Reuse existing patterns, naming, folder layout, and abstractions before adding new ones.
- If the task seems to require an architectural change, propose it and get approval first.

## 3. Never invent domain rules

- Do not invent business requirements, fares, refund rules, cancellation windows, baggage limits, seat classes, quota rules, identity/age rules, or railway policies.
- Do not hardcode policy values. Read them from approved configuration or the documented source of truth.
- If a rule is unclear or unspecified, stop and ask. "Reasonable default" is not acceptable for booking or money behavior.
- The MVP non-goals are binding: no cancellation, automatic refunds, refund dashboard, waitlist, seat classes, or per-person ticket caps. Do not raise the 100-seats-per-departure cap without explicit approval.

## 4. Change discipline

- Make the smallest change that satisfies the task.
- No unrelated edits, drive-by refactors, formatting churn, dependency upgrades, or renames.
- Do not touch generated files, lockfiles, or migrations unless the task requires it.
- Preserve existing behavior unless the task explicitly changes it.

## 5. Code quality

- Use TypeScript consistently. No `any` to bypass types; prefer precise types, discriminated unions, and `unknown` + narrowing at boundaries.
- Keep functions small and single-purpose. Prefer explicit, readable code over clever code.
- Keep domain logic (pricing, availability, booking state) separate from transport/UI/persistence concerns.
- **UI: use shadcn/ui** components from `web/components/ui` for new UI work (project style `base-nova` on `@base-ui/react`). Compose or extend them instead of hand-rolling primitives; add components with the project's shadcn setup. Any new npm dependency still needs §11 approval.
- No dead code, commented-out blocks, or speculative abstractions.

## 6. Validation and errors

- Validate every external input at the boundary: HTTP params/body/query, CLI args, env vars, queue/webhook payloads, and DB results where shape matters.
- Use schema validation (e.g. the project's existing validator) rather than hand-rolled checks where available.
- Fail fast with clear, typed errors. Never swallow errors or return success on failure.
- Distinguish user errors (4xx / validation) from system errors (5xx / infrastructure). Do not leak stack traces, SQL, or internal IDs to clients.
- Never log secrets, tokens, full payment data, or unnecessary PII.

## 7. Security, integrity, and booking correctness

These are the highest-priority constraints. When in doubt, choose correctness over convenience.

- **Server is the only authority.** Never trust client-supplied prices, discounts, totals, seat availability, seat status, user identity/role, or payment status.
- Recompute prices and availability server-side from trusted data at the moment of booking.
- Enforce authorization server-side on every route and action; never rely on hidden UI.
- Payments: verify status via the payment provider (signed webhook or server-side lookup). Never mark a booking paid from a client callback alone. Make payment handling idempotent and replay-safe.
- Seats: prevent double-booking and overselling under concurrency using atomic conditional updates, unique indexes, or transactions — not read-then-write checks. Seat holds are **10 minutes** and must expire deterministically; expired holds are released lazily with no cron.
- If payment verifies after a hold expires and the seat is unavailable, set `MANUAL_REVIEW`, notify the passenger, and do not assign another seat. No automatic refunds.
- Money: store and compute in integer minor units; never use floats. Keep currency explicit.
- Time: store UTC; make timezone and travel-date rules explicit. Never use the server's local time implicitly.
- Data integrity: use unique indexes, schema validation, and atomic single-document updates; use transactions only where a multi-document write must be all-or-nothing. Booking state transitions must be explicit and validated — no arbitrary status writes.
- Treat all external input and third-party responses as untrusted.

## 8. Tests

- Write tests for critical business logic: pricing, seat allocation/availability, the 100-seat cap, booking state transitions, payment verification, and authorization. Email and search are tested only where they carry booking-critical behavior.
- Include concurrency tests for seat allocation and idempotency tests for payments/bookings where applicable.
- Tests must be deterministic and independent: no shared mutable state, no reliance on execution order, no real network/payment calls (use approved fakes/sandbox).
- Bug fixes start with a failing test that reproduces the bug.
- Do not delete or weaken tests to make a change pass.

## 9. Documentation

- Update docs when behavior, APIs, schemas, configuration, or decisions change.
- Record significant architectural decisions (ADRs) and keep them consistent with the code.
- Keep examples and contracts accurate; do not document behavior that is not implemented. (`docs/DATABASE.md`, `docs/API.md`, `docs/openapi.yaml`, `docs/ACCEPTANCE-CRITERIA.md`, `docs/planning/*`, `docs/ARCHITECTURE.md` are documentation only; no application code.)
- Keep `AGENTS.md` compact; do not add generic advice; only high-signal repo-specific rules.

## 10. Verification and reporting

Before claiming completion, run the project's own checks (typecheck, lint, tests, build) and confirm the output. If a command or script is not defined, say so instead of guessing. **Currently `web/` defines `dev`/`build`/`lint`/`typecheck` (run them inside `web/`); `api/` has no application source and only an npm-init placeholder `test` that exits `1`; no tests, no `db:*`, no CI. Do not invent commands. `docs/planning/` time estimates are not commitments; no checks are defined there.**

Report back with:

1. **Changed files** — paths and a one-line purpose each.
2. **Tests executed** — exact commands and what they covered.
3. **Results** — pass/fail, with relevant output for failures.
4. **Remaining issues** — known gaps, skipped checks, assumptions, or follow-ups.

Never state that something is implemented, fixed, or tested unless you verified it. If you could not verify it, say so explicitly.

## 11. Approval gates

Stop and ask before:

- Any destructive or irreversible database operation (drop/truncate, bulk delete/update, destructive migration, data backfill on real data).
- Any production change, deployment, release, or feature-flag flip.
- Any external service action: live payments, refunds, emails/SMS to real users, third-party account changes, or calls against production credentials.
- Adding/removing dependencies, changing auth/payment providers, or altering public API contracts.
- Anything that could affect existing bookings, money, or customer data.

Prefer a dry run, sandbox, or read-only check first, and show the plan before executing.
