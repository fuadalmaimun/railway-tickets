import { cache } from "react"
import { headers } from "next/headers"
import { forbidden, redirect } from "next/navigation"

import { auth } from "@/lib/auth"
import { canAccessHref } from "@/lib/dashboard"

/**
 * Server-side session read for the dashboard. Next.js route guards are UX only;
 * the Express API must repeat role and scope checks on every request.
 */
export const getDashboardSession = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() })

  if (!session) {
    redirect("/login")
  }

  return session
})

export async function requireDashboardHref(href: string) {
  const session = await getDashboardSession()

  if (!canAccessHref(session.user.role, href)) {
    forbidden()
  }

  return session
}
