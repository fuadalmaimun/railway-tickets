import type { Metadata } from "next"

import { DashboardShell } from "@/components/dashboard/dashboard-shell"
import { getDashboardSession } from "@/lib/dashboard-session"

export const metadata: Metadata = {
  title: "Dashboard | RailWay",
  description: "Role-scoped workspace for users, routes, trains, fares, departures, bookings, and payments.",
}

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const session = await getDashboardSession()

  return (
    <DashboardShell
      role={session.user.role ?? "passenger"}
      name={session.user.name}
      email={session.user.email}
    >
      {children}
    </DashboardShell>
  )
}
