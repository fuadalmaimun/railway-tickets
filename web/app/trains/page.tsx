import type { Metadata } from "next"
import { headers } from "next/headers"
import { AlertCircle, SearchX } from "lucide-react"

import { BookingSearch } from "@/components/booking-search"
import { Navbar } from "@/components/navbar"
import { TrainResults } from "@/components/train-results"
import { auth } from "@/lib/auth"
import { searchTrains } from "@/lib/trains"

export const metadata: Metadata = {
  title: "Search trains | RailWay",
  description: "Search available train departures.",
}

type TrainsPageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

const dateFormatter = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeZone: "UTC",
})

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

function parsePassengerCount(value: string | undefined) {
  const count = Number.parseInt(value ?? "", 10)
  return Number.isFinite(count) && count > 0 ? count : 1
}

function formatTravelDate(value: string) {
  const date = new Date(`${value}T00:00:00.000Z`)

  return Number.isNaN(date.getTime()) ? value : dateFormatter.format(date)
}

async function loadTrains(filters: {
  from: string
  to: string
  date: string
}) {
  try {
    return { ok: true as const, trains: await searchTrains(filters) }
  } catch {
    return { ok: false as const }
  }
}

export default async function TrainsPage({ searchParams }: TrainsPageProps) {
  const params = await searchParams
  const from = (firstValue(params.from) ?? "").trim()
  const to = (firstValue(params.to) ?? "").trim()
  const date = (firstValue(params.date) ?? "").trim()
  const hasFilters = Boolean(from || to || date)
  const passengers = parsePassengerCount(firstValue(params.passengers))
  const [result, session] = await Promise.all([
    loadTrains({ from, to, date }),
    auth.api.getSession({ headers: await headers() }),
  ])

  const searchQuery = new URLSearchParams()
  if (from) {
    searchQuery.set("from", from)
  }
  if (to) {
    searchQuery.set("to", to)
  }
  if (date) {
    searchQuery.set("date", date)
  }
  searchQuery.set("passengers", String(passengers))

  const filterParts = [
    from || to ? `${from || "Any station"} → ${to || "Any station"}` : null,
    date ? formatTravelDate(date) : null,
  ].filter(Boolean)

  return (
    <div className="min-h-svh bg-paper">
      <Navbar />
      <main className="mx-auto w-full max-w-[1240px] px-4 py-10 sm:px-6 lg:px-8">
        <BookingSearch
          defaultFrom={from}
          defaultTo={to}
          defaultDate={date}
          defaultPassengers={passengers}
        />

        <section className="mt-7">
          {result.ok ? (
            result.trains.length > 0 ? (
              <TrainResults
                trains={result.trains}
                filterLabel={hasFilters ? filterParts.join(" · ") : null}
                searchQuery={searchQuery.toString()}
                isAuthenticated={Boolean(session)}
              />
            ) : (
              <div className="flex flex-col items-center gap-2 rounded-[20px] border border-rail-100 bg-white px-6 py-12 text-center shadow-[0_18px_45px_-38px_rgba(7,27,47,0.45)]">
                <span className="grid size-11 place-items-center rounded-2xl bg-rail-50 text-rail-500 ring-1 ring-rail-100">
                  <SearchX className="size-5" strokeWidth={1.9} />
                </span>
                <p className="text-[14px] font-semibold text-rail-950">
                  No trains found
                </p>
                <p className="max-w-sm text-[12.5px] leading-relaxed text-slate-500">
                  {hasFilters
                    ? "No trains run on this route and date. Try a different search."
                    : "No trains have been added yet."}
                </p>
              </div>
            )
          ) : (
            <div
              role="alert"
              className="flex items-center gap-3 rounded-[16px] border border-red-200 bg-red-50 px-5 py-4 text-red-800"
            >
              <AlertCircle
                className="size-5 shrink-0 text-red-500"
                strokeWidth={2}
              />
              <div>
                <p className="text-[13px] font-semibold">
                  Could not load trains
                </p>
                <p className="mt-0.5 text-[12px]">Try again in a moment.</p>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
