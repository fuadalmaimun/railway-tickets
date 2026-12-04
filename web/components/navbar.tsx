"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { AnimatePresence, motion } from "motion/react"
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Menu,
  Ticket,
  X,
} from "lucide-react"

import { BrandMark } from "@/components/brand-mark"
import { authClient } from "@/lib/auth-client"
import { isDashboardRole } from "@/lib/dashboard"
import { cn } from "@/lib/utils"

const navigation = [
  { label: "Home", href: "/" },
  { label: "Trains", href: "/trains" },
  { label: "Routes", href: "/routes" },
  { label: "My Bookings", href: "/bookings" },
]

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

const menuItemClass =
  "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium text-slate-600 transition-colors hover:bg-slate-100/80 hover:text-rail-950 focus-visible:bg-slate-100/80 focus-visible:text-rail-950 focus-visible:outline-none"

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href)
}

function getRoleLabel(role?: string | null) {
  if (!role) {
    return "Passenger"
  }

  return role.charAt(0).toUpperCase() + role.slice(1)
}

function getInitials(name?: string, email?: string) {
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

export function Navbar() {
  const pathname = usePathname()
  const router = useRouter()
  const [menuOpen, setMenuOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const userMenuRef = useRef<HTMLDivElement>(null)
  const { data: session, isPending } = authClient.useSession()

  const canOpenDashboard = isDashboardRole(session?.user.role)

  async function handleSignOut() {
    setSigningOut(true)
    const { error } = await authClient.signOut()
    setSigningOut(false)

    if (!error) {
      setUserMenuOpen(false)
      setMenuOpen(false)
      router.push("/")
      router.refresh()
    }
  }

  useEffect(() => {
    if (!userMenuOpen) {
      return
    }

    function handlePointerDown(event: PointerEvent) {
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(event.target as Node)
      ) {
        setUserMenuOpen(false)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setUserMenuOpen(false)
      }
    }

    document.addEventListener("pointerdown", handlePointerDown)
    document.addEventListener("keydown", handleKeyDown)

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [userMenuOpen])

  useEffect(() => {
    if (!menuOpen) {
      return
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false)
      }
    }

    const desktop = window.matchMedia("(min-width: 1024px)")
    function handleDesktopChange() {
      if (desktop.matches) {
        setMenuOpen(false)
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    desktop.addEventListener("change", handleDesktopChange)

    return () => {
      window.removeEventListener("keydown", handleKeyDown)
      desktop.removeEventListener("change", handleDesktopChange)
    }
  }, [menuOpen])

  return (
    <header className="sticky top-0 z-50 px-3 pt-3 sm:px-4">
      <div className="relative mx-auto w-full max-w-[1240px] rounded-[20px] border border-white/70 bg-white/85 shadow-[0_18px_50px_-28px_rgba(7,27,47,0.35)] ring-1 ring-rail-950/[0.04] backdrop-blur-xl supports-[backdrop-filter]:bg-white/80">
        <div className="flex h-16 items-center gap-7 px-3 sm:px-4 lg:px-5">
          <Link
            href="/"
            aria-label="RailWay home"
            className="group -ml-1 flex shrink-0 items-center gap-2.5 rounded-xl px-1 py-1 outline-none focus-visible:ring-2 focus-visible:ring-rail-500/40 focus-visible:ring-offset-2"
          >
            <BrandMark className="size-9 transition-transform duration-300 group-hover:-translate-y-0.5" />
            <span className="text-[19px] font-semibold tracking-[-0.045em] text-rail-950">
              RailWay
            </span>
          </Link>

          <nav aria-label="Main" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {navigation.map((item) => {
                const active = isActive(pathname, item.href)

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-2 rounded-full px-3.5 py-2 text-[13.5px] font-medium transition-colors duration-200 outline-none focus-visible:ring-2 focus-visible:ring-rail-500/40 focus-visible:ring-offset-2",
                        active
                          ? "bg-rail-950 text-white"
                          : "text-slate-500 hover:bg-slate-100/80 hover:text-rail-950"
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "size-1.5 rounded-full transition-colors",
                          active ? "bg-signal-400" : "bg-transparent"
                        )}
                      />
                      {item.label}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>

          <div className="ml-auto hidden items-center gap-1.5 lg:flex">
            {!isPending && canOpenDashboard ? (
              <Link
                href="/dashboard"
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/80 px-3.5 text-[13px] font-semibold text-rail-950 transition-colors hover:bg-white focus-visible:ring-2 focus-visible:ring-rail-500/40 focus-visible:ring-offset-2 focus-visible:outline-none"
              >
                <LayoutDashboard className="size-4" strokeWidth={1.9} />
                Dashboard
              </Link>
            ) : null}
            {isPending ? (
              <div
                aria-hidden="true"
                className="h-10 w-48 animate-pulse rounded-full bg-slate-100"
              />
            ) : session ? (
              <div ref={userMenuRef} className="relative">
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={userMenuOpen}
                  onClick={() => setUserMenuOpen((open) => !open)}
                  className="flex items-center gap-2 rounded-full border border-slate-200/80 bg-white/80 py-1 pr-2 pl-1 transition-colors hover:bg-white focus-visible:ring-2 focus-visible:ring-rail-500/40 focus-visible:ring-offset-2 focus-visible:outline-none"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-rail-950 text-[11px] font-semibold text-white">
                    {getInitials(session.user.name, session.user.email)}
                  </span>
                  <span className="max-w-[132px] truncate text-[12.5px] font-semibold text-rail-950">
                    {session.user.name}
                  </span>
                  <span className="rounded-full bg-signal-400/20 px-2 py-0.5 text-[9.5px] font-bold tracking-[0.1em] text-rail-900 uppercase">
                    {getRoleLabel(session.user.role)}
                  </span>
                  <ChevronDown
                    className={cn(
                      "size-3.5 text-slate-400 transition-transform duration-200",
                      userMenuOpen && "rotate-180"
                    )}
                    strokeWidth={2}
                  />
                </button>

                <AnimatePresence>
                  {userMenuOpen ? (
                    <motion.div
                      role="menu"
                      aria-label="Account"
                      initial={{ opacity: 0, y: -6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.98 }}
                      transition={{ duration: 0.18, ease: EASE }}
                      className="absolute top-full right-0 z-50 mt-2 w-64 origin-top-right overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-[0_24px_60px_-24px_rgba(7,27,47,0.4)]"
                    >
                      <div className="px-3 py-2.5">
                        <p className="truncate text-[13px] font-semibold text-rail-950">
                          {session.user.name}
                        </p>
                        <p className="mt-0.5 truncate text-[11.5px] text-slate-400">
                          {session.user.email}
                        </p>
                        <span className="mt-2 inline-block rounded-full bg-signal-400/20 px-2 py-0.5 text-[9px] font-bold tracking-[0.1em] text-rail-900 uppercase">
                          {getRoleLabel(session.user.role)}
                        </span>
                      </div>

                      <div className="my-1 h-px bg-slate-100" />

                      {canOpenDashboard ? (
                        <Link
                          href="/dashboard"
                          role="menuitem"
                          onClick={() => setUserMenuOpen(false)}
                          className={menuItemClass}
                        >
                          <LayoutDashboard className="size-4" strokeWidth={1.9} />
                          Dashboard
                        </Link>
                      ) : null}

                      <Link
                        href="/bookings"
                        role="menuitem"
                        onClick={() => setUserMenuOpen(false)}
                        className={menuItemClass}
                      >
                        <Ticket className="size-4" strokeWidth={1.9} />
                        My bookings
                      </Link>

                      <div className="my-1 h-px bg-slate-100" />

                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleSignOut}
                        disabled={signingOut}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:bg-red-50 focus-visible:text-red-600 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {signingOut ? (
                          <LoaderCircle className="size-4 animate-spin" />
                        ) : (
                          <LogOut className="size-4" strokeWidth={1.9} />
                        )}
                        {signingOut ? "Signing out..." : "Log out"}
                      </button>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-full px-4 py-2 text-[13.5px] font-medium text-rail-900 transition-colors duration-200 hover:bg-slate-100/80 hover:text-rail-950 focus-visible:ring-2 focus-visible:ring-rail-500/40 focus-visible:ring-offset-2 focus-visible:outline-none"
                >
                  Log in
                </Link>
                <Link
                  href="/register"
                  className="group ml-1 inline-flex h-10 items-center gap-1.5 rounded-full bg-rail-950 px-[18px] text-[13.5px] font-semibold text-white shadow-[0_8px_20px_-10px_rgba(7,27,47,0.8)] transition-colors duration-200 hover:bg-rail-800 focus-visible:ring-2 focus-visible:ring-rail-500/50 focus-visible:ring-offset-2 focus-visible:outline-none"
                >
                  Get started
                  <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls={menuOpen ? "mobile-navigation" : undefined}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((open) => !open)}
            className="ml-auto grid size-10 place-items-center rounded-full border border-slate-200/90 bg-white text-rail-950 shadow-[0_1px_2px_rgba(7,27,47,0.04)] transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-rail-500/40 focus-visible:ring-offset-2 focus-visible:outline-none lg:hidden"
          >
            {menuOpen ? (
              <X className="size-[18px]" strokeWidth={1.9} />
            ) : (
              <Menu className="size-[18px]" strokeWidth={1.9} />
            )}
          </button>
        </div>

        <AnimatePresence>
          {menuOpen ? (
            <motion.div
              id="mobile-navigation"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: EASE }}
              className="absolute inset-x-0 top-full mt-2 overflow-hidden rounded-[20px] border border-white/70 bg-white p-2 shadow-[0_30px_70px_-30px_rgba(7,27,47,0.45)] lg:hidden"
            >
              <nav aria-label="Mobile">
                <ul className="space-y-0.5">
                  {navigation.map((item) => {
                    const active = isActive(pathname, item.href)

                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          aria-current={active ? "page" : undefined}
                          onClick={() => setMenuOpen(false)}
                          className={cn(
                            "flex items-center justify-between rounded-xl px-3.5 py-3 text-[15px] font-medium transition-colors",
                            active
                              ? "bg-rail-950 text-white"
                              : "text-slate-600 hover:bg-slate-100/80 hover:text-rail-950"
                          )}
                        >
                          <span className="flex items-center gap-2.5">
                            <span
                              aria-hidden="true"
                              className={cn(
                                "size-1.5 rounded-full",
                                active ? "bg-signal-400" : "bg-slate-300"
                              )}
                            />
                            {item.label}
                          </span>
                          <ChevronRight
                            className={cn(
                              "size-4",
                              active ? "text-white/50" : "text-slate-300"
                            )}
                            strokeWidth={2}
                          />
                        </Link>
                      </li>
                    )
                  })}
                </ul>

                <div className="mt-3 border-t border-slate-100 pt-3">
                  {isPending ? (
                    <div
                      aria-hidden="true"
                      className="h-12 animate-pulse rounded-2xl bg-slate-100"
                    />
                  ) : session ? (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2.5 rounded-2xl bg-paper px-3 py-2.5">
                        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-rail-950 text-[11px] font-semibold text-white">
                          {getInitials(session.user.name, session.user.email)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13.5px] font-semibold text-rail-950">
                            {session.user.name}
                          </p>
                          <p className="mt-0.5 text-[10px] font-bold tracking-[0.1em] text-rail-500 uppercase">
                            {getRoleLabel(session.user.role)}
                          </p>
                        </div>
                      </div>
                      {canOpenDashboard ? (
                        <Link
                          href="/dashboard"
                          onClick={() => setMenuOpen(false)}
                          className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-rail-950 text-[14px] font-semibold text-white shadow-[0_8px_20px_-10px_rgba(7,27,47,0.8)] transition-colors hover:bg-rail-800 focus-visible:ring-2 focus-visible:ring-rail-500/50 focus-visible:ring-offset-2 focus-visible:outline-none"
                        >
                          <LayoutDashboard className="size-4" strokeWidth={1.9} />
                          Dashboard
                        </Link>
                      ) : null}
                      <button
                        type="button"
                        onClick={handleSignOut}
                        disabled={signingOut}
                        className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white text-[14px] font-medium text-rail-950 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:ring-2 focus-visible:ring-rail-500/40 focus-visible:ring-offset-2 focus-visible:outline-none"
                      >
                        {signingOut ? (
                          <LoaderCircle className="size-4 animate-spin" />
                        ) : (
                          <LogOut className="size-4" />
                        )}
                        {signingOut ? "Signing out..." : "Log out"}
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <Link
                        href="/login"
                        onClick={() => setMenuOpen(false)}
                        className="inline-flex h-11 items-center justify-center rounded-full border border-slate-200 bg-white text-[14px] font-medium text-rail-950 transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-rail-500/40 focus-visible:ring-offset-2 focus-visible:outline-none"
                      >
                        Log in
                      </Link>
                      <Link
                        href="/register"
                        onClick={() => setMenuOpen(false)}
                        className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-rail-950 text-[14px] font-semibold text-white shadow-[0_8px_20px_-10px_rgba(7,27,47,0.8)] transition-colors hover:bg-rail-800 focus-visible:ring-2 focus-visible:ring-rail-500/50 focus-visible:ring-offset-2 focus-visible:outline-none"
                      >
                        Get started
                        <ArrowRight className="size-3.5" />
                      </Link>
                    </div>
                  )}
                </div>
              </nav>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </header>
  )
}
