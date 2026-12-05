import type { Metadata } from "next"
import { headers } from "next/headers"
import { notFound, redirect } from "next/navigation"

import { BookingForm } from "@/components/booking-form"
import { Navbar } from "@/components/navbar"
import { auth } from "@/lib/auth"
import { buildAuthHref } from "@/lib/redirect"
import { getTrainById } from "@/lib/trains"

export const metadata: Metadata = {
  title: "Book a train | RailWay",
  description: "Review your selected train and continue booking.",
}

type BookingPageProps = {
  params: Promise<{ id: string }>
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

function parsePassengerCount(value: string | undefined) {
  const count = Number.parseInt(value ?? "", 10)
  return Number.isFinite(count) && count > 0 ? Math.min(count, 100) : 1
}

export default async function BookingPage({
  params,
  searchParams,
}: BookingPageProps) {
  const { id } = await params
  const query = await searchParams
  const session = await auth.api.getSession({ headers: await headers() })

  if (!session) {
    const preservedQuery = new URLSearchParams()
    for (const [key, value] of Object.entries(query)) {
      const singleValue = firstValue(value)
      if (singleValue !== undefined) {
        preservedQuery.set(key, singleValue)
      }
    }
    const qs = preservedQuery.toString()
    const currentPath = `/trains/${encodeURIComponent(id)}${qs ? `?${qs}` : ""}`
    redirect(buildAuthHref("/login", currentPath))
  }

  const train = await getTrainById(id)

  if (!train) {
    notFound()
  }

  const from = (firstValue(query.from) ?? "").trim()
  const to = (firstValue(query.to) ?? "").trim()
  const date = (firstValue(query.date) ?? "").trim()
  const passengers = parsePassengerCount(firstValue(query.passengers))

  const backQuery = new URLSearchParams()
  if (from) {
    backQuery.set("from", from)
  }
  if (to) {
    backQuery.set("to", to)
  }
  if (date) {
    backQuery.set("date", date)
  }
  backQuery.set("passengers", String(passengers))

  const backHref = `/trains?${backQuery.toString()}`

  return (
    <div className="min-h-svh bg-paper">
      <Navbar />
      <main className="mx-auto w-full max-w-[1160px] px-4 py-6 sm:px-6 lg:px-8">
        <BookingForm
          train={train}
          defaultDate={date}
          defaultFrom={from}
          defaultTo={to}
          defaultPassengers={passengers}
          defaultFirstPassengerName={session.user.name ?? ""}
          backHref={backHref}
        />
      </main>
    </div>
  )
}
