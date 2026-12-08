"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { authClient } from "@/lib/auth-client"
import { buildAuthHref } from "@/lib/redirect"
import type { TrainFare, TrainSearchResult } from "@/lib/trains"
import {
  durationMinutes,
  offDayLabel,
  shortDuration,
  stopLabel,
} from "@/lib/train-format"
import { cn } from "@/lib/utils"

type TrainResultsProps = {
  trains: TrainSearchResult[]
  filterLabel?: string | null
  searchQuery?: string
  isAuthenticated?: boolean
}

const SORTS = [
  { id: "departure", label: "Departure" },
  { id: "duration", label: "Duration" },
  { id: "name", label: "Name" },
] as const

type SortKey = (typeof SORTS)[number]["id"]

function formatFare(fare: TrainFare | null) {
  if (!fare) {
    return "Fare not set"
  }

  return `${(fare.amountMinor / 100).toFixed(2)} ${fare.currency}`
}

function compareNullableNumber(a: number | null, b: number | null) {
  if (a === null && b === null) {
    return 0
  }

  if (a === null) {
    return 1
  }

  if (b === null) {
    return -1
  }

  return a - b
}

function compareNullableText(a: string | null, b: string | null) {
  if (a === null && b === null) {
    return 0
  }

  if (a === null) {
    return 1
  }

  if (b === null) {
    return -1
  }

  return a.localeCompare(b)
}

function sortTrains(trains: TrainSearchResult[], sort: SortKey) {
  return [...trains].sort((a, b) => {
    if (sort === "name") {
      return a.name.localeCompare(b.name)
    }

    if (sort === "duration") {
      return compareNullableNumber(
        durationMinutes(a.duration),
        durationMinutes(b.duration)
      )
    }

    return compareNullableText(a.departureTime, b.departureTime)
  })
}

export function TrainResults({
  trains,
  filterLabel,
  searchQuery = "",
  isAuthenticated = false,
}: TrainResultsProps) {
  const [sort, setSort] = useState<SortKey>("departure")
  const { data: session, isPending } = authClient.useSession()
  const isSignedIn = isPending ? isAuthenticated : Boolean(session)
  const sortedTrains = sortTrains(trains, sort)
  const sortLabel = SORTS.find((option) => option.id === sort)?.label
  const timedTrains = trains.filter((train) => durationMinutes(train.duration))
  const fastestId =
    timedTrains.length > 1
      ? timedTrains.reduce((fastest, train) =>
          (durationMinutes(train.duration) ?? Infinity) <
          (durationMinutes(fastest.duration) ?? Infinity)
            ? train
            : fastest
        ).id
      : null

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-rail-950">
            {trains.length} {trains.length === 1 ? "train" : "trains"}
          </h2>
          <p className="mt-0.5 text-[11.5px] text-slate-500">
            {filterLabel ? `${filterLabel} · ` : ""}Sorted by{" "}
            {sortLabel?.toLowerCase()}
          </p>
        </div>

        <div
          role="group"
          aria-label="Sort trains"
          className="flex flex-wrap items-center gap-1"
        >
          {SORTS.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={sort === option.id}
              onClick={() => setSort(option.id)}
              className={cn(
                "rounded-full px-3 py-1.5 text-[11.5px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-rail-500/40 focus-visible:outline-none",
                sort === option.id
                  ? "bg-rail-950 text-white"
                  : "text-slate-500 hover:bg-white hover:text-rail-900"
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <ul className="mt-4 space-y-3">
        {sortedTrains.map((train) => {
          const isFastest = train.id === fastestId
          const offDay = offDayLabel(train.runningDays)
          const bookingHref = `/trains/${encodeURIComponent(train.id)}${
            searchQuery ? `?${searchQuery}` : ""
          }`
          const targetHref = isSignedIn
            ? bookingHref
            : buildAuthHref("/login", bookingHref)

          return (
            <li key={train.id}>
              <article className="rounded-[18px] border border-rail-100 bg-white p-4 shadow-[0_18px_45px_-38px_rgba(7,27,47,0.45)] transition-colors sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-rail-950">
                      {train.name}
                    </h3>
                    <span className="rounded border border-rail-200 bg-rail-50 px-1.5 py-0.5 text-[9.5px] font-semibold tracking-[0.02em] text-rail-600">
                      {train.code}
                    </span>
                    {train.trainType ? (
                      <span className="text-[10.5px] text-slate-400">
                        {train.trainType}
                      </span>
                    ) : null}
                    {isFastest ? (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                        Fastest
                      </span>
                    ) : null}
                  </div>

                  {offDay ? (
                    <p className="shrink-0 text-[10.5px] text-slate-500">
                      {offDay}
                    </p>
                  ) : null}
                </div>

                <div className="mt-4 flex items-center gap-2 sm:gap-3">
                  <div className="w-[80px] shrink-0 sm:w-[96px]">
                    <p className="text-[21px] leading-none font-semibold tracking-[-0.03em] text-rail-950 tabular-nums sm:text-[24px]">
                      {train.departureTime ?? "--:--"}
                    </p>
                    <p className="mt-1.5 truncate text-[10.5px] text-slate-500">
                      {train.route.source}
                    </p>
                    {train.sourceCode ? (
                      <p className="text-[9px] font-medium tracking-[0.05em] text-slate-400">
                        {train.sourceCode}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col items-center gap-1">
                    <span className="text-[10.5px] whitespace-nowrap text-slate-500">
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
                    <p className="text-[21px] leading-none font-semibold tracking-[-0.03em] text-rail-950 tabular-nums sm:text-[24px]">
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

                <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <ul className="flex flex-wrap items-center gap-1.5">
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

                  <div className="flex items-center gap-3">
                    <p className="text-right">
                      <span className="block text-[10px] font-semibold tracking-[0.1em] text-slate-500 uppercase">
                        Fare / seat
                      </span>
                      <span
                        className={cn(
                          "text-[14px] font-semibold",
                          train.fare ? "text-rail-950" : "text-slate-400"
                        )}
                      >
                        {formatFare(train.fare)}
                      </span>
                    </p>

                    <Link
                      href={targetHref}
                      className={cn(
                        buttonVariants(),
                        "h-9 gap-1.5 rounded-lg bg-rail-950 px-4 text-[12px] font-semibold text-white hover:bg-rail-800"
                      )}
                    >
                      Select train
                      <ArrowRight strokeWidth={2} />
                    </Link>
                  </div>
                </div>
              </article>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
