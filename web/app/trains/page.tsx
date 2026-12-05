import type { Metadata } from "next"

import { BookingSearch } from "@/components/booking-search"
import { Navbar } from "@/components/navbar"

export const metadata: Metadata = {
  title: "Search trains | RailWay",
  description: "Search available train departures.",
}

type TrainsPageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

function parsePassengerCount(value: string | undefined) {
  const count = Number.parseInt(value ?? "", 10)
  return Number.isFinite(count) && count > 0 ? count : 1
}

export default async function TrainsPage({ searchParams }: TrainsPageProps) {
  const params = await searchParams

  return (
    <div className="min-h-svh bg-paper">
      <Navbar />
      <main className="mx-auto w-full max-w-[1240px] px-4 py-10 sm:px-6 lg:px-8">
        <BookingSearch
          defaultFrom={firstValue(params.from) ?? ""}
          defaultTo={firstValue(params.to) ?? ""}
          defaultDate={firstValue(params.date) ?? ""}
          defaultPassengers={parsePassengerCount(
            firstValue(params.passengers)
          )}
        />
      </main>
    </div>
  )
}
