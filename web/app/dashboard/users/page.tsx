import type { Metadata } from "next"

import { UsersManager } from "@/components/dashboard/users-manager"
import { requireDashboardHref } from "@/lib/dashboard-session"

export const metadata: Metadata = {
  title: "Users | RailWay admin",
  description: "Browse accounts and change roles between passenger, operator, and admin.",
}

export default async function UsersPage() {
  await requireDashboardHref("/dashboard/users")

  return <UsersManager />
}
