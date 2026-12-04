import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import type { LucideIcon } from "lucide-react"
import {
  ArrowLeft,
  CalendarDays,
  CreditCard,
  Receipt,
  Route as RouteIcon,
  Ticket,
  TrainFront,
} from "lucide-react"

import { requireDashboardHref } from "@/lib/dashboard-session"

type Section = {
  title: string
  description: string
  icon: LucideIcon
  planned: string[]
  operatorDescription?: string
  operatorPlanned?: string[]
}

const sections: Record<string, Section> = {
  routes: {
    title: "Routes",
    description: "Create and edit the origin and destination pairs that trains travel between.",
    icon: RouteIcon,
    planned: [
      "List every route with its origin, destination, and active state.",
      "Create and edit a route.",
      "Reject duplicate routes with a clear message.",
    ],
  },
  trains: {
    title: "Trains",
    description: "Register trains and decide which operator runs each one.",
    operatorDescription:
      "The trains assigned to you. Train records are managed by an admin.",
    icon: TrainFront,
    planned: [
      "List trains with their code, name, and assigned operator.",
      "Create and edit a train.",
      "Assign or clear an operator.",
    ],
    operatorPlanned: [
      "View the trains assigned to you.",
      "Open a train to see its departures.",
    ],
  },
  fares: {
    title: "Fares",
    description: "Set the one fare that applies to each route.",
    icon: Receipt,
    planned: [
      "Show the fare for each route.",
      "Reject zero or negative fares.",
      "Keep the snapshotted fare on existing bookings unchanged.",
    ],
  },
  departures: {
    title: "Departures",
    description: "Create departures, block unsold seats, and view the passenger manifest.",
    operatorDescription:
      "Manage departures for your trains and block unsold seats.",
    icon: CalendarDays,
    planned: [
      "List departures across every train.",
      "Create and edit a departure.",
      "Block or unblock an unsold seat.",
      "Open a departure manifest.",
    ],
    operatorPlanned: [
      "List departures for your trains.",
      "Create and edit a departure for your trains.",
      "Block or unblock an unsold seat.",
    ],
  },
  bookings: {
    title: "Bookings",
    description: "Monitor bookings and inspect the seats, passengers, and payment behind each one.",
    icon: Ticket,
    planned: [
      "Browse bookings with their status and amount.",
      "Open a booking to see its seats and passenger names.",
      "Flag MANUAL_REVIEW cases with an explanation.",
    ],
  },
  payments: {
    title: "Payments",
    description: "Review provider transaction status for every payment attempt.",
    icon: CreditCard,
    planned: [
      "List payment attempts with their provider status.",
      "Open the payment record behind a booking.",
      "Surface MANUAL_REVIEW cases without guessing provider state.",
    ],
  },
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ section: string }>
}): Promise<Metadata> {
  const { section } = await params
  const config = sections[section]

  return {
    title: config ? `${config.title} | RailWay dashboard` : "Dashboard | RailWay",
  }
}

export default async function SectionPage({
  params,
}: {
  params: Promise<{ section: string }>
}) {
  const { section } = await params
  const config = sections[section]

  if (!config) {
    notFound()
  }

  const session = await requireDashboardHref(`/dashboard/${section}`)
  const isOperator = session.user.role === "operator"
  const description =
    isOperator && config.operatorDescription
      ? config.operatorDescription
      : config.description
  const planned =
    isOperator && config.operatorPlanned ? config.operatorPlanned : config.planned

  const Icon = config.icon

  return (
    <div className="space-y-5">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[12.5px] font-medium text-slate-500 transition-colors hover:bg-white hover:text-rail-950 focus-visible:ring-2 focus-visible:ring-rail-500/40 focus-visible:outline-none"
      >
        <ArrowLeft className="size-3.5" strokeWidth={2} />
        Back to dashboard
      </Link>

      <section className="rounded-[28px] border border-slate-200/80 bg-white px-5 py-10 text-center shadow-[0_1px_2px_rgba(7,27,47,0.03)] sm:px-8 sm:py-14">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-rail-50 text-rail-700 ring-1 ring-rail-100">
          <Icon className="size-6" strokeWidth={1.8} />
        </span>

        <span className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-paper px-3 py-1 text-[10px] font-bold tracking-[0.12em] text-slate-500 uppercase">
          <span className="size-1.5 rounded-full bg-signal-500" />
          Planned page
        </span>

        <h1 className="mt-3 text-[28px] leading-tight font-semibold tracking-[-0.045em] text-rail-950">
          {config.title}
        </h1>
        <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-slate-500">
          {description}
        </p>

        <div className="mx-auto mt-7 max-w-lg rounded-2xl border border-slate-200/80 bg-paper/60 px-4 py-4 text-left">
          <p className="text-[10px] font-bold tracking-[0.14em] text-slate-400 uppercase">
            What will live here
          </p>
          <ul className="mt-2.5 space-y-2">
            {planned.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2 text-[12.5px] leading-relaxed text-slate-600"
              >
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-rail-300" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="mt-6 text-[11.5px] text-slate-400">
          The dashboard shell is ready. This screen is not built yet.
        </p>
      </section>
    </div>
  )
}
