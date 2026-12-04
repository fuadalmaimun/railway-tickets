"use client"

import { useEffect, useState, type ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  ArrowLeft,
  Home,
  Menu,
  ShieldAlert,
  X,
} from "lucide-react"

import { BrandMark } from "@/components/brand-mark"
import { getNavigationForRole } from "@/lib/dashboard"
import { cn } from "@/lib/utils"

function isActive(
  pathname: string,
  item: { href: string; exact?: boolean }
) {
  if (item.exact) {
    return pathname === item.href
  }

  return pathname === item.href || pathname.startsWith(`${item.href}/`)
}

function getInitials(name?: string | null, email?: string | null) {
  const source = name?.trim() || email?.split("@")[0] || "?"

  const parts = source.split(/\s+/).filter(Boolean)
  if (parts.length === 0) {
    return "?"
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase()
  }

  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase()
}

function getRoleLabel(role: string) {
  return role.charAt(0).toUpperCase() + role.slice(1)
}

export function DashboardShell({
  role,
  name,
  email,
  children,
}: {
  role: string
  name: string
  email: string
  children: ReactNode
}) {
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)

  const navigation = getNavigationForRole(role)
  const allItems = navigation.flatMap((group) => group.items)
  const current = allItems.find((item) => isActive(pathname, item))

  useEffect(() => {
    if (!menuOpen) {
      return
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false)
      }
    }

    window.addEventListener("keydown", handleKeyDown)

    return () => {
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [menuOpen])

  return (
    <div className="min-h-svh bg-paper">
      {menuOpen ? (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 z-40 bg-rail-950/45 backdrop-blur-sm lg:hidden"
        />
      ) : null}

      <aside
        aria-label="Dashboard navigation"
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[272px] flex-col bg-rail-950 text-white transition-transform duration-300 ease-out lg:translate-x-0",
          menuOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-16 shrink-0 items-center gap-2.5 px-4">
          <Link
            href="/dashboard"
            onClick={() => setMenuOpen(false)}
            className="group flex items-center gap-2.5 rounded-xl px-1 py-1 outline-none focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:ring-offset-2 focus-visible:ring-offset-rail-950"
          >
            <BrandMark className="size-9 transition-transform duration-300 group-hover:-translate-y-0.5" />
            <span className="text-[19px] font-semibold tracking-[-0.045em]">RailWay</span>
          </Link>

          <span className="rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-[9.5px] font-bold tracking-[0.12em] uppercase">
            {role}
          </span>

          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMenuOpen(false)}
            className="ml-auto grid size-9 place-items-center rounded-full text-white/60 transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none lg:hidden"
          >
            <X className="size-4" strokeWidth={2} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 pb-4 [scrollbar-color:rgba(255,255,255,0.18)_transparent] [scrollbar-width:thin]">
          {navigation.map((group) => (
            <div key={group.label} className="mt-4 first:mt-2">
              <p className="px-3 pb-1.5 text-[10px] font-semibold tracking-[0.18em] text-white/35 uppercase">
                {group.label}
              </p>

              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const active = isActive(pathname, item)
                  const Icon = item.icon

                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        onClick={() => setMenuOpen(false)}
                        className={cn(
                          "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-white/40",
                          active
                            ? "bg-white/10 text-white"
                            : "text-white/55 hover:bg-white/[0.06] hover:text-white"
                        )}
                      >
                        <Icon
                          className={cn(
                            "size-[17px] shrink-0",
                            active ? "text-signal-400" : "text-white/40"
                          )}
                          strokeWidth={1.9}
                        />
                        {item.label}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-white/10 p-3">
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.08em] text-signal-300 uppercase">
              <ShieldAlert className="size-3.5" strokeWidth={2} />
              {role === "admin"
                ? "Admin access"
                : role === "operator"
                  ? "Scoped access"
                  : "No dashboard access"}
            </p>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-white/45">
              {role === "admin"
                ? "Full platform access. Every action is still checked by the API."
                : role === "operator"
                  ? "You only see trains assigned to you and their departures."
                  : "Passenger accounts use the public site and their own bookings."}
            </p>
          </div>

          <Link
            href="/"
            onClick={() => setMenuOpen(false)}
            className="mt-2 flex items-center gap-2 rounded-xl px-3 py-2 text-[12.5px] font-medium text-white/45 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none"
          >
            <ArrowLeft className="size-3.5" strokeWidth={2} />
            Back to site
          </Link>
        </div>
      </aside>

      <div className="lg:pl-[272px]">
        <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-paper/85 backdrop-blur-xl">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              aria-label="Open navigation"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)}
              className="grid size-10 shrink-0 place-items-center rounded-full border border-slate-200 bg-white text-rail-950 shadow-[0_1px_2px_rgba(7,27,47,0.04)] transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-rail-500/40 focus-visible:ring-offset-2 focus-visible:outline-none lg:hidden"
            >
              <Menu className="size-[18px]" strokeWidth={1.9} />
            </button>

            <div className="min-w-0">
              <p className="text-[10px] font-bold tracking-[0.16em] text-slate-400 uppercase">
                {getRoleLabel(role)}
              </p>
              <p className="truncate text-[14px] font-semibold tracking-[-0.02em] text-rail-950">
                {current?.label ?? "Dashboard"}
              </p>
            </div>

            <div className="ml-auto flex items-center gap-2">
              <Link
                href="/"
                aria-label="Back to home"
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 text-[12px] font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-rail-950 focus-visible:ring-2 focus-visible:ring-rail-500/40 focus-visible:ring-offset-2 focus-visible:outline-none sm:px-3"
              >
                <Home className="size-3.5" strokeWidth={2} />
                <span className="hidden sm:inline">Home</span>
              </Link>

              <div className="flex items-center gap-2 rounded-full border border-slate-200/80 bg-white py-1 pr-2.5 pl-1">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-rail-950 text-[11px] font-semibold text-white">
                  {getInitials(name, email)}
                </span>
                <span className="hidden max-w-[140px] truncate text-[12.5px] font-semibold text-rail-950 sm:block">
                  {name}
                </span>
                <span className="rounded-full bg-rail-100 px-2 py-0.5 text-[9.5px] font-bold tracking-[0.08em] text-rail-800 uppercase">
                  {role}
                </span>
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1240px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  )
}
