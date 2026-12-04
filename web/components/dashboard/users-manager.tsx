"use client"

import { useMemo, useState } from "react"
import { Check, ChevronDown, Search, ShieldAlert, Users } from "lucide-react"

import {
  mockUsers,
  userRoles,
  type AdminUser,
  type UserRole,
} from "@/lib/mock-users"
import { cn } from "@/lib/utils"

const joinedFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
})

const roleDot: Record<UserRole, string> = {
  passenger: "bg-slate-400",
  operator: "bg-signal-500",
  admin: "bg-rail-700",
}

function getInitials(fullName: string) {
  const parts = fullName.split(/\s+/).filter(Boolean)

  if (parts.length === 0) {
    return "?"
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase()
  }

  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase()
}

export function UsersManager() {
  const [users, setUsers] = useState<AdminUser[]>(mockUsers)
  const [query, setQuery] = useState("")
  const [notice, setNotice] = useState<string | null>(null)

  const filteredUsers = useMemo(() => {
    const term = query.trim().toLowerCase()

    if (!term) {
      return users
    }

    return users.filter(
      (user) =>
        user.fullName.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term)
    )
  }, [query, users])

  const counts = useMemo(
    () =>
      users.reduce(
        (totals, user) => {
          totals[user.role] += 1
          return totals
        },
        { passenger: 0, operator: 0, admin: 0 }
      ),
    [users]
  )

  function changeRole(user: AdminUser, role: UserRole) {
    if (role === user.role) {
      return
    }

    setUsers((current) =>
      current.map((item) => (item.id === user.id ? { ...item, role } : item))
    )
    setNotice(`${user.fullName} is now ${role}. Preview only — nothing was saved.`)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] leading-tight font-semibold tracking-[-0.04em] text-rail-950">
            Users
          </h1>
          <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-slate-500">
            Browse accounts and change a person&apos;s role. Role changes take effect on the
            next request once the server endpoint exists.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11.5px] font-medium text-slate-500">
            <Users className="size-3.5" strokeWidth={2} />
            {users.length} accounts
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-signal-600/25 bg-signal-400/15 px-3 py-1.5 text-[11.5px] font-semibold text-rail-900">
            <span className="size-1.5 rounded-full bg-signal-600" />
            Mock data
          </span>
        </div>
      </div>

      <section
        aria-label="Role summary"
        className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
      >
        {(
          [
            { label: "Total", value: users.length, dot: "bg-rail-950" },
            { label: "Passengers", value: counts.passenger, dot: "bg-slate-400" },
            { label: "Operators", value: counts.operator, dot: "bg-signal-500" },
            { label: "Admins", value: counts.admin, dot: "bg-rail-700" },
          ] as const
        ).map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-[0_1px_2px_rgba(7,27,47,0.03)]"
          >
            <p className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.12em] text-slate-400 uppercase">
              <span className={cn("size-1.5 rounded-full", stat.dot)} />
              {stat.label}
            </p>
            <p className="mt-1 text-[24px] leading-none font-semibold tracking-[-0.04em] text-rail-950">
              {stat.value}
            </p>
          </div>
        ))}
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(7,27,47,0.03)]">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400"
              strokeWidth={2}
            />
            <label htmlFor="user-search" className="sr-only">
              Search users by name or email
            </label>
            <input
              id="user-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search name or email"
              className="h-9 w-full rounded-full border border-slate-200 bg-paper/60 pr-3 pl-9 text-[13px] text-rail-950 outline-none transition placeholder:text-slate-400 focus:border-rail-500 focus:bg-white focus:ring-4 focus:ring-rail-500/10"
            />
          </div>

          <p className="text-[11.5px] text-slate-400">
            Showing {filteredUsers.length} of {users.length}
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-100 bg-paper/50">
                <th
                  scope="col"
                  className="px-4 py-2.5 text-[10px] font-bold tracking-[0.12em] text-slate-400 uppercase"
                >
                  Person
                </th>
                <th
                  scope="col"
                  className="px-4 py-2.5 text-[10px] font-bold tracking-[0.12em] text-slate-400 uppercase"
                >
                  Role
                </th>
                <th
                  scope="col"
                  className="px-4 py-2.5 text-[10px] font-bold tracking-[0.12em] text-slate-400 uppercase"
                >
                  Email status
                </th>
                <th
                  scope="col"
                  className="px-4 py-2.5 text-[10px] font-bold tracking-[0.12em] text-slate-400 uppercase"
                >
                  Joined
                </th>
              </tr>
            </thead>

            <tbody>
              {filteredUsers.map((user) => (
                <tr
                  key={user.id}
                  className="border-b border-slate-100 last:border-0 hover:bg-paper/40"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-rail-950 text-[11px] font-semibold text-white">
                        {getInitials(user.fullName)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold text-rail-950">
                          {user.fullName}
                        </p>
                        <p className="truncate text-[11.5px] text-slate-400">{user.email}</p>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="relative inline-flex items-center">
                        <span
                          aria-hidden="true"
                          className={cn(
                            "pointer-events-none absolute left-2.5 size-1.5 rounded-full",
                            roleDot[user.role]
                          )}
                        />
                        <label htmlFor={`role-${user.id}`} className="sr-only">
                          Role for {user.fullName}
                        </label>
                        <select
                          id={`role-${user.id}`}
                          value={user.role}
                          onChange={(event) =>
                            changeRole(user, event.target.value as UserRole)
                          }
                          className="h-8 appearance-none rounded-full border border-slate-200 bg-white pr-7 pl-6 text-[12px] font-medium text-rail-950 outline-none transition hover:border-slate-300 focus:border-rail-500 focus:ring-4 focus:ring-rail-500/10"
                        >
                          {userRoles.map((role) => (
                            <option key={role} value={role}>
                              {role}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          className="pointer-events-none absolute right-2 size-3.5 text-slate-400"
                          strokeWidth={2}
                        />
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-3">
                    {user.emailVerifiedAt ? (
                      <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-emerald-700">
                        <Check className="size-3.5" strokeWidth={2.5} />
                        Verified
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-slate-400">
                        <span className="size-1.5 rounded-full bg-slate-300" />
                        Unverified
                      </span>
                    )}
                  </td>

                  <td className="px-4 py-3 text-[12px] text-slate-500">
                    {joinedFormatter.format(new Date(user.createdAt))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredUsers.length === 0 ? (
          <div className="px-4 py-12 text-center">
            <p className="text-[14px] font-semibold text-rail-950">No users found</p>
            <p className="mt-1 text-[12.5px] text-slate-500">
              Try a different name or email address.
            </p>
          </div>
        ) : null}
      </section>

      <p aria-live="polite" className="min-h-5 text-[12.5px] text-slate-500">
        {notice ?? ""}
      </p>

      <section
        aria-label="Pending rules"
        className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5"
      >
        <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-500">
          <ShieldAlert className="size-4" strokeWidth={2} />
        </span>
        <div>
          <p className="text-[12.5px] font-semibold text-rail-950">
            Not connected to the API yet
          </p>
          <p className="mt-0.5 text-[12px] leading-relaxed text-slate-500">
            Role changes stay in this browser tab. Operator-account creation and the
            last-admin rule are still pending decisions, so this preview enforces neither.
          </p>
        </div>
      </section>
    </div>
  )
}
