import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, Clock, MapPin, Ticket, Users } from "lucide-react"

import { Navbar } from "@/components/navbar"
import { buttonVariants } from "@/components/ui/button"
import {
  offDayLabel,
  shortDuration,
  stopLabel,
} from "@/lib/train-format"
import { getTrainById } from "@/lib/trains"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "Book a train | RailWay",
  description: "Review your selected train and continue booking.",
}

type BookingPageProps = {
  params: Promise<{ id: string }>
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
  if (!value) {
    return null
  }

  const date = new Date(`${value}T00:00:00.000Z`)

  return Number.isNaN(date.getTime()) ? value : dateFormatter.format(date)
}

export default async function BookingPage({
  params,
  searchParams,
}: BookingPageProps) {
  const { id } = await params
  const query = await searchParams
  const train = await getTrainById(id)

  if (!train) {
    notFound()
  }

  const from = (firstValue(query.from) ?? "").trim()
  const to = (firstValue(query.to) ?? "").trim()
  const date = (firstValue(query.date) ?? "").trim()
  const passengers = parsePassengerCount(firstValue(query.passengers))
  const offDay = offDayLabel(train.runningDays)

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
  const travelDate = formatTravelDate(date)
  const offDayValue = offDay ? offDay.replace(/^Off day: /, "") : "Not set"

  return (
    <div className="min-h-svh bg-paper">
      <Navbar />
      <main className="mx-auto w-full max-w-[900px] px-4 py-8 sm:px-6 lg:px-8">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 rounded-full border border-rail-200 bg-white px-3 py-1.5 text-[12px] font-medium text-slate-600 shadow-sm transition-colors hover:border-rail-300 hover:text-rail-950 focus-visible:ring-2 focus-visible:ring-rail-500/40 focus-visible:outline-none"
        >
          <ArrowLeft className="size-3.5" strokeWidth={2} />
          Back to search results
        </Link>

        <section className="mt-4 rounded-[22px] border border-rail-100 bg-white p-5 shadow-[0_24px_60px_-42px_rgba(7,27,47,0.45)] sm:p-6">
          <p className="text-[10.5px] font-semibold tracking-[0.13em] text-rail-500 uppercase">
            Booking
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <h1 className="text-[24px] leading-tight font-semibold tracking-[-0.03em] text-rail-950">
              {train.name}
            </h1>
            <span className="rounded border border-rail-200 bg-rail-50 px-1.5 py-0.5 text-[9.5px] font-semibold tracking-[0.02em] text-rail-600">
              {train.code}
            </span>
            {train.trainType ? (
              <span className="text-[11px] text-slate-400">
                {train.trainType}
              </span>
            ) : null}
          </div>

          <div className="mt-5 flex items-center gap-2 sm:gap-3">
            <div className="w-[80px] shrink-0 sm:w-[96px]">
              <p className="text-[23px] leading-none font-semibold tracking-[-0.03em] text-rail-950 tabular-nums sm:text-[26px]">
                {train.departureTime ?? "--:--"}
              </p>
              <div className="mt-1.5 flex items-start gap-1">
                <MapPin className="mt-px size-3 shrink-0 text-rail-400" />
                <div className="min-w-0">
                  <p className="truncate text-[10.5px] text-slate-500">
                    {train.route.source}
                  </p>
                  {train.sourceCode ? (
                    <p className="text-[9px] font-medium tracking-[0.05em] text-slate-400">
                      {train.sourceCode}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="flex min-w-0 flex-1 flex-col items-center gap-1">
              <span className="flex items-center gap-1 text-[10.5px] whitespace-nowrap text-slate-500">
                <Clock className="size-3 shrink-0 text-rail-400" />
                {shortDuration(train.duration) ?? "Not scheduled"}
              </span>
              <div className="flex w-full items-center gap-1.5">
                <span className="size-1.5 shrink-0 rounded-full bg-rail-300" />
                <span className="h-px flex-1 bg-rail-200" />
                <span className="size-1.5 shrink-0 rounded-full bg-rail-300" />
              </div>
              <span className="text-[9.5px] whitespace-nowrap text-slate-400">
                {stopLabel(train.route.stops)}
              </span>
            </div>

            <div className="w-[80px] shrink-0 text-right sm:w-[96px]">
              <p className="text-[23px] leading-none font-semibold tracking-[-0.03em] text-rail-950 tabular-nums sm:text-[26px]">
                {train.arrivalTime ?? "--:--"}
              </p>
              <p className="mt-1.5 truncate text-[10.5px] text-slate-500">
                {train.route.destination ?? "Destination not set"}
              </p>
              {train.destinationCode ? (
                <p className="text-[9px] font-medium tracking-[0.05em] text-slate-400">
                  {train.destinationCode}
                </p>
              ) : null}
            </div>
          </div>

          <div className="mt-4 border-t border-dashed border-rail-200" />

          <ul className="mt-3 flex flex-wrap items-center gap-1.5">
            {train.facilities.length > 0 ? (
              train.facilities.map((facility) => (
                <li
                  key={facility}
                  className="rounded-md border border-rail-100 bg-rail-50 px-2 py-1 text-[10px] font-medium text-rail-600"
                >
                  {facility}
                </li>
              ))
            ) : (
              <li className="text-[10.5px] text-slate-400">
                No facilities listed
              </li>
            )}
          </ul>
        </section>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <section className="rounded-[18px] border border-rail-100 bg-white p-5">
            <h2 className="text-[14px] font-semibold text-rail-950">
              Journey details
            </h2>
            <dl className="mt-3 space-y-2 text-[12.5px]">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500">Journey date</dt>
                <dd className="font-medium text-rail-950">
                  {travelDate ?? "Not selected"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500">Passengers</dt>
                <dd className="flex items-center gap-1.5 font-medium text-rail-950">
                  <Users className="size-3.5 text-rail-400" strokeWidth={1.9} />
                  {passengers}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500">Off day</dt>
                <dd className="font-medium text-rail-950">{offDayValue}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500">Route</dt>
                <dd className="text-right font-medium text-rail-950">
                  {train.route.source}
                  {train.route.destination
                    ? ` → ${train.route.destination}`
                    : ""}
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-[18px] border border-dashed border-rail-200 bg-rail-50/60 p-5">
            <span className="grid size-9 place-items-center rounded-xl bg-white text-rail-500 ring-1 ring-rail-100">
              <Ticket className="size-4" strokeWidth={1.9} />
            </span>
            <h2 className="mt-2 text-[14px] font-semibold text-rail-950">
              Seat selection
            </h2>
            <p className="mt-1 text-[12px] leading-relaxed text-slate-500">
              Seat selection and payment are not connected yet. Your train and
              search details are ready here for that step.
            </p>
          </section>
        </div>

        <div className="mt-4 flex justify-end">
          <Link
            href={backHref}
            className={cn(
              buttonVariants({ variant: "outline" }),
              "h-9 rounded-lg border-rail-200 bg-white px-4 text-[12px] font-semibold text-rail-900 hover:bg-rail-50"
            )}
          >
            Change train
          </Link>
        </div>
      </main>
    </div>
  )
}
