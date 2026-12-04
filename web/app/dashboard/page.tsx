import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, ShieldAlert } from "lucide-react"

import { getDashboardLinks } from "@/lib/dashboard"
import { requireDashboardHref } from "@/lib/dashboard-session"
import { mockUsers } from "@/lib/mock-users"

export const metadata: Metadata = {
  title: "Dashboard | RailWay",
}

export default async function DashboardPage() {
  const session = await requireDashboardHref("/dashboard")
  const role = session.user.role ?? "passenger"
  const isAdmin = role === "admin"

  const links = getDashboardLinks(role).filter(
    (link) => link.href !== "/dashboard"
  )

  const roleCounts = mockUsers.reduce(
    (counts, user) => {
      counts[user.role] += 1
      return counts
    },
    { passenger: 0, operator: 0, admin: 0 }
  )

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-[28px] bg-rail-950 px-5 py-7 text-white sm:px-8 sm:py-9">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -top-24 -right-16 size-64 rounded-full bg-rail-700/40 blur-3xl" />
          <div className="absolute -bottom-28 left-10 size-56 rounded-full bg-signal-500/10 blur-3xl" />
        </div>

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-semibold tracking-[0.16em] uppercase backdrop-blur">
              <span className="size-1.5 rounded-full bg-signal-400" />
              {isAdmin ? "Admin workspace" : "Operator workspace"}
            </p>

            <h1 className="mt-4 max-w-xl text-[32px] leading-[1.02] font-semibold tracking-[-0.05em] sm:text-[40px]">
              {isAdmin
                ? "Run the railway from one place."
                : "Your trains, your departures."}
            </h1>

            <p className="mt-3 max-w-lg text-[13.5px] leading-relaxed text-white/55">
              {isAdmin
                ? "A single shell for the platform: people and roles, the route and train catalog, fares, departures, and booking monitoring."
                : "Manage the trains assigned to you and their schedules. Other operators' trains, fares, users, and payments stay out of scope."}
            </p>
          </div>

          {isAdmin ? (
            <div className="flex flex-wrap gap-2">
              {(["passenger", "operator", "admin"] as const).map((roleName) => (
                <div
                  key={roleName}
                  className="rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3 backdrop-blur"
                >
                  <p className="text-[22px] leading-none font-semibold tracking-[-0.04em]">
                    {roleCounts[roleName]}
                  </p>
                  <p className="mt-1.5 text-[9.5px] font-bold tracking-[0.14em] text-white/40 uppercase">
                    {roleName}s
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3.5 backdrop-blur">
              <p className="text-[10px] font-bold tracking-[0.14em] text-white/40 uppercase">
                Scope
              </p>
              <p className="mt-1 max-w-[230px] text-[12.5px] leading-relaxed text-white/70">
                Only trains where you are the assigned operator. No fares, users, or
                payments.
              </p>
            </div>
          )}
        </div>
      </section>

      <section
        aria-label="Preview notice"
        className="flex items-start gap-3 rounded-2xl border border-signal-600/20 bg-signal-400/10 px-4 py-3.5"
      >
        <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-signal-400/25 text-rail-900">
          <ShieldAlert className="size-4" strokeWidth={2} />
        </span>
        <div>
          <p className="text-[13px] font-semibold text-rail-950">Role-gated preview</p>
          <p className="mt-0.5 text-[12.5px] leading-relaxed text-slate-600">
            Pages now check your role on the server. Most screens are still placeholders,
            and the user list is mock data until the API exists.
          </p>
        </div>
      </section>

      <section aria-labelledby="modules-heading">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2
              id="modules-heading"
              className="text-[17px] font-semibold tracking-[-0.03em] text-rail-950"
            >
              Modules
            </h2>
            <p className="mt-0.5 text-[12.5px] text-slate-500">
              {isAdmin
                ? "Seven areas from the admin journey. Each one gets built out next."
                : "The areas available to your role."}
            </p>
          </div>
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {links.map((link) => {
            const Icon = link.icon

            return (
              <Link
                key={link.href}
                href={link.href}
                className="group flex flex-col rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(7,27,47,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:border-rail-200 hover:shadow-[0_16px_36px_-24px_rgba(7,27,47,0.35)] focus-visible:ring-2 focus-visible:ring-rail-500/40 focus-visible:ring-offset-2 focus-visible:outline-none"
              >
                <span className="grid size-9 place-items-center rounded-xl bg-rail-50 text-rail-700 ring-1 ring-rail-100">
                  <Icon className="size-[17px]" strokeWidth={1.9} />
                </span>

                <p className="mt-3 flex items-center gap-1.5 text-[14px] font-semibold tracking-[-0.02em] text-rail-950">
                  {link.label}
                  <ArrowRight className="size-3.5 text-slate-300 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-rail-600" />
                </p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-slate-500">
                  {!isAdmin && link.operatorDescription
                    ? link.operatorDescription
                    : link.description}
                </p>
              </Link>
            )
          })}
        </div>
      </section>
    </div>
  )
}
