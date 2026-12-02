# Next.js template

This is a Next.js template with shadcn/ui.

## Authentication

Authentication runs in this Next.js app with `better-auth` and MongoDB.

1. Copy `.env.example` to `.env.local`.
2. Set `MONGODB_URI`, `MONGODB_DB`, `BETTER_AUTH_SECRET`, and `BETTER_AUTH_URL`.
3. Run `npm run dev`.

### Current mapping and deviations

- The `users` and `sessions` collection names are used. Better Auth also creates its internal `account` and `verification` collections.
- Better Auth stores the password hash on the `account` document, not in `users.passwordHash`.
- Better Auth stores the raw session token in `sessions.token`; it does not hash it into `tokenHash` as `docs/DATABASE.md` §4 specifies. This is a known deviation of the Mongo adapter.
- Better Auth always writes `sessions.ipAddress` and `sessions.userAgent`; a session hook sets both to `null`, so no IP or user-agent data is stored.
- `users.fullName` is mapped to Better Auth's `name` field.
- `users.role` is server-owned and defaults to `passenger`; a sign-up request cannot set it.
- IDs are generated as 24-hex strings to stay compatible with the documented ObjectId shape.
- Sign-up creates an unverified session so the navbar can show the role immediately. A verification email is still sent, and booking must require a verified email.
- Until Resend is configured, the verification link is printed to the dev-server terminal in development. Production sign-up fails instead of silently skipping email delivery.

Password reset (A9) is not implemented.

## Adding components

To add components to your app, run the following command:

```bash
npx shadcn@latest add button
```

This will place the ui components in the `components` directory.

## Using components

To use the components in your app, import them as follows:

```tsx
import { Button } from "@/components/ui/button";
```
