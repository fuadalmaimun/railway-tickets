import type { LucideIcon } from "lucide-react"
import {
  CalendarDays,
  CreditCard,
  LayoutDashboard,
  Receipt,
  Route as RouteIcon,
  Ticket,
  TrainFront,
  Users,
} from "lucide-react"

/** Only these roles may open the dashboard at all. */
export const dashboardRoles = ["admin", "operator"] as const

export type DashboardRole = (typeof dashboardRoles)[number]

export type DashboardLink = {
  label: string
  href: string
  icon: LucideIcon
  group: string
  roles: readonly DashboardRole[]
  description: string
  operatorDescription?: string
}

/**
 * One list drives the sidebar, the overview cards, and the URL guard.
 * Add a link here and its access rule travels with it.
 */
export const dashboardLinks: DashboardLink[] = [
  {
    label: "Overview",
    href: "/dashboard",
    icon: LayoutDashboard,
    group: "Overview",
    roles: ["admin", "operator"],
    description: "See the areas available to your role.",
  },
  {
    label: "Users",
    href: "/dashboard/users",
    icon: Users,
    group: "Access",
    roles: ["admin"],
    description:
      "Review accounts and change roles between passenger, operator, and admin.",
  },
  {
    label: "Routes",
    href: "/dashboard/routes",
    icon: RouteIcon,
    group: "Operations",
    roles: ["admin"],
    description: "Create and edit origin and destination routes.",
  },
  {
    label: "Trains",
    href: "/dashboard/trains",
    icon: TrainFront,
    group: "Operations",
    roles: ["admin", "operator"],
    description: "Register trains and assign them to an operator.",
    operatorDescription: "View and manage the trains you created.",
  },
  {
    label: "Fares",
    href: "/dashboard/fares",
    icon: Receipt,
    group: "Operations",
    roles: ["admin"],
    description: "Set one fare per route. Changes apply to new bookings only.",
  },
  {
    label: "Departures",
    href: "/dashboard/departures",
    icon: CalendarDays,
    group: "Operations",
    roles: ["admin", "operator"],
    description: "Create departures, block unsold seats, and view manifests.",
    operatorDescription:
      "Manage departures, seats, and manifests for your trains.",
  },
  {
    label: "Bookings",
    href: "/dashboard/bookings",
    icon: Ticket,
    group: "Monitoring",
    roles: ["admin"],
    description:
      "Monitor bookings and open seats, passengers, and payment records.",
  },
  {
    label: "Payments",
    href: "/dashboard/payments",
    icon: CreditCard,
    group: "Monitoring",
    roles: ["admin"],
    description: "Review provider transaction status and manual-review cases.",
  },
]

export function isDashboardRole(
  role: string | null | undefined
): role is DashboardRole {
  return role === "admin" || role === "operator"
}

export function getDashboardLinks(role: string | null | undefined) {
  if (!isDashboardRole(role)) {
    return []
  }

  return dashboardLinks.filter((link) => link.roles.includes(role))
}

export function canAccessHref(
  role: string | null | undefined,
  href: string
) {
  const link = dashboardLinks.find((item) => item.href === href)

  return !!link && isDashboardRole(role) && link.roles.includes(role)
}

export function getNavigationForRole(role: string | null | undefined) {
  const groups: { label: string; items: DashboardLink[] }[] = []

  for (const link of getDashboardLinks(role)) {
    const group = groups.find((item) => item.label === link.group)

    if (group) {
      group.items.push(link)
    } else {
      groups.push({ label: link.group, items: [link] })
    }
  }

  return groups
}
