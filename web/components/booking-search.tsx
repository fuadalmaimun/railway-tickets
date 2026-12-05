"use client"

import { useState } from "react"
import {
  ArrowRight,
  CalendarDays,
  Flag,
  MapPin,
  Minus,
  Plus,
  Search,
  Users,
} from "lucide-react"

import { cn } from "@/lib/utils"

const fieldClassName =
  "group flex min-h-[64px] min-w-0 items-center gap-2.5 rounded-[18px] px-3.5 py-2.5 transition-colors hover:bg-rail-50/70 focus-within:bg-rail-50 focus-within:ring-2 focus-within:ring-rail-500/20 focus-within:ring-inset lg:rounded-none lg:first:rounded-l-[18px]"

const labelClassName =
  "block text-[10.5px] font-semibold tracking-[0.13em] text-slate-500 uppercase"

const inputClassName =
  "mt-0.5 block w-full min-w-0 bg-transparent text-[15px] font-medium text-rail-950 outline-none placeholder:font-normal placeholder:text-slate-500"

const iconClassName = "size-4 shrink-0 text-rail-400"

type BookingSearchProps = {
  defaultFrom?: string
  defaultTo?: string
  defaultDate?: string
  defaultPassengers?: number
}

export function BookingSearch({
  defaultFrom = "",
  defaultTo = "",
  defaultDate = "",
  defaultPassengers = 1,
}: BookingSearchProps) {
  const [passengers, setPassengers] = useState(defaultPassengers)

  return (
    <form
      action="/trains"
      method="get"
      aria-label="Search trains"
      className="rounded-[26px] border border-white/80 bg-white/95 p-2 shadow-[0_36px_90px_-36px_rgba(7,27,47,0.5)] ring-1 ring-rail-950/[0.06] backdrop-blur-xl"
    >
      <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_0.95fr_1fr_auto] lg:items-center lg:gap-0 lg:divide-x lg:divide-slate-200/70">
        <label className={fieldClassName} htmlFor="from-station">
          <MapPin className={iconClassName} strokeWidth={1.9} />
          <span className="min-w-0 flex-1">
            <span className={labelClassName}>From</span>
            <input
              id="from-station"
              name="from"
              type="text"
              defaultValue={defaultFrom}
              placeholder="Dhaka"
              autoComplete="off"
              className={inputClassName}
            />
          </span>
        </label>

        <label className={fieldClassName} htmlFor="to-station">
          <Flag className={iconClassName} strokeWidth={1.9} />
          <span className="min-w-0 flex-1">
            <span className={labelClassName}>To</span>
            <input
              id="to-station"
              name="to"
              type="text"
              defaultValue={defaultTo}
              placeholder="Chattogram"
              autoComplete="off"
              className={inputClassName}
            />
          </span>
        </label>

        <label className={fieldClassName} htmlFor="journey-date">
          <CalendarDays className={iconClassName} strokeWidth={1.9} />
          <span className="min-w-0 flex-1">
            <span className={labelClassName}>Journey date</span>
            <input
              id="journey-date"
              name="date"
              type="date"
              defaultValue={defaultDate}
              className={cn(
                inputClassName,
                "relative [color-scheme:light] [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0"
              )}
            />
          </span>
        </label>

        <div
          role="group"
          aria-labelledby="passengers-label"
          className={cn(fieldClassName, "items-center")}
        >
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <Users className={iconClassName} strokeWidth={1.9} />
            <div className="min-w-0">
              <span id="passengers-label" className={labelClassName}>
                Passengers
              </span>
              <span
                aria-live="polite"
                className="mt-0.5 block text-[15px] font-medium text-rail-950 tabular-nums"
              >
                {passengers}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              aria-label="Remove one passenger"
              disabled={passengers <= 1}
              onClick={() => setPassengers((count) => Math.max(1, count - 1))}
              className="grid size-7 place-items-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:border-rail-200 hover:bg-rail-50 hover:text-rail-900 focus-visible:ring-2 focus-visible:ring-rail-500/40 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-35"
            >
              <Minus className="size-3.5" strokeWidth={2} />
            </button>
            <button
              type="button"
              aria-label="Add one passenger"
              onClick={() => setPassengers((count) => count + 1)}
              className="grid size-7 place-items-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:border-rail-200 hover:bg-rail-50 hover:text-rail-900 focus-visible:ring-2 focus-visible:ring-rail-500/40 focus-visible:outline-none"
            >
              <Plus className="size-3.5" strokeWidth={2} />
            </button>
          </div>

          <input type="hidden" name="passengers" value={passengers} />
        </div>

        <div className="col-span-1 mt-1 sm:col-span-2 lg:col-span-1 lg:mt-0 lg:flex lg:items-center lg:pl-2">
          <button
            type="submit"
            className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-[16px] bg-rail-950 px-5 text-[14px] font-semibold text-white shadow-[0_14px_30px_-14px_rgba(7,27,47,0.8)] transition-all duration-200 hover:bg-rail-800 focus-visible:ring-2 focus-visible:ring-signal-400 focus-visible:ring-offset-2 focus-visible:outline-none active:translate-y-px lg:my-1 lg:h-[56px] lg:min-w-[176px]"
          >
            <Search className="size-4" strokeWidth={2} />
            Search Trains
            <ArrowRight className="size-3.5 opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:opacity-70" />
          </button>
        </div>
      </div>
    </form>
  )
}
