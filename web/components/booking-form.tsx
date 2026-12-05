"use client"

import { useId, useState, type FormEvent } from "react"
import Link from "next/link"
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  Trash2,
  UserRound,
} from "lucide-react"

import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { offDayLabel } from "@/lib/train-format"
import type { TrainSearchResult } from "@/lib/trains"
import { cn } from "@/lib/utils"

const MAX_SEATS = 100
const SEATS_PER_COACH = 20
const COACH_RANGES = Array.from(
  { length: MAX_SEATS / SEATS_PER_COACH },
  (_, index) => ({
    index,
    label: `Seats ${index * SEATS_PER_COACH + 1}–${(index + 1) * SEATS_PER_COACH}`,
    start: index * SEATS_PER_COACH + 1,
    end: (index + 1) * SEATS_PER_COACH,
  })
)

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const

const displayDateFormatter = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeZone: "UTC",
})

const lightInputClassName =
  "h-11 rounded-xl border-slate-200 bg-white px-3.5 text-[14px] text-rail-950 shadow-[0_1px_2px_rgba(7,27,47,0.03)] placeholder:text-slate-400 focus-visible:border-rail-500 focus-visible:ring-4 focus-visible:ring-rail-500/10 disabled:bg-slate-50 disabled:text-slate-500 aria-invalid:border-red-400 aria-invalid:ring-4 aria-invalid:ring-red-500/10"

const lightLabelClassName =
  "text-[13px] font-semibold tracking-[-0.01em] text-rail-950"

type BookingFormProps = {
  train: TrainSearchResult
  defaultDate?: string
  defaultFrom?: string
  defaultTo?: string
  defaultPassengers?: number
  backHref: string
}

type FormErrors = {
  travelDate?: string
  route?: string
  seats?: string
  passengers?: Record<number, string>
}

type BookingDraft = {
  travelDate: string
  boardingStation: string
  destinationStation: string
  passengers: Array<{
    seatNumber: number
    passengerName: string
  }>
}

function getTodayUtcDate() {
  return new Date().toISOString().slice(0, 10)
}

function parseUtcDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null
  }

  const date = new Date(`${value}T00:00:00.000Z`)
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    return null
  }

  return date
}

function formatDateLabel(value: string) {
  const date = parseUtcDate(value)
  return date ? displayDateFormatter.format(date) : value || "Not selected"
}

function matchStopIndex(stops: string[], query: string) {
  const normalized = query.trim().toLowerCase()
  if (!normalized) {
    return -1
  }

  return stops.findIndex((stop) => stop.toLowerCase().includes(normalized))
}

function resolveInitialStops(
  stops: string[],
  defaultFrom: string,
  defaultTo: string
) {
  if (stops.length === 0) {
    return { boarding: "", destination: "" }
  }

  if (stops.length === 1) {
    return { boarding: stops[0], destination: stops[0] }
  }

  const fromIndex = matchStopIndex(stops, defaultFrom)
  const toIndex = matchStopIndex(stops, defaultTo)

  const boardingIndex =
    fromIndex >= 0 && fromIndex < stops.length - 1 ? fromIndex : 0
  const destinationIndex =
    toIndex > boardingIndex ? toIndex : stops.length - 1

  return {
    boarding: stops[boardingIndex],
    destination: stops[destinationIndex],
  }
}

function buildInitialSeats(count: number) {
  const clamped = Math.min(Math.max(count, 1), MAX_SEATS)
  return Array.from({ length: clamped }, (_, index) => index + 1)
}

export function BookingForm({
  train,
  defaultDate = "",
  defaultFrom = "",
  defaultTo = "",
  defaultPassengers = 1,
  backHref,
}: BookingFormProps) {
  const formId = useId()
  const stops = train.route.stops
  const initialStops = resolveInitialStops(stops, defaultFrom, defaultTo)
  const hasMultipleStops = stops.length > 2
  const todayDate = getTodayUtcDate()

  const [travelDate, setTravelDate] = useState(defaultDate)
  const [boardingStation, setBoardingStation] = useState(initialStops.boarding)
  const [destinationStation, setDestinationStation] = useState(
    initialStops.destination
  )
  const [selectedSeats, setSelectedSeats] = useState<number[]>(() =>
    buildInitialSeats(defaultPassengers)
  )
  const [passengerNames, setPassengerNames] = useState<Record<number, string>>(
    {}
  )
  const [activeCoach, setActiveCoach] = useState(0)
  const [errors, setErrors] = useState<FormErrors>({})
  const [draft, setDraft] = useState<BookingDraft | null>(null)

  const sortedSeats = [...selectedSeats].sort((a, b) => a - b)
  const parsedDate = parseUtcDate(travelDate)
  const selectedWeekday = parsedDate ? WEEKDAYS[parsedDate.getUTCDay()] : null
  const runsOnSelectedDate =
    !selectedWeekday ||
    train.runningDays.length === 0 ||
    train.runningDays.some(
      (day) => day.toLowerCase() === selectedWeekday.toLowerCase()
    )
  const offDaySummary = offDayLabel(train.runningDays)

  function clearDraft() {
    if (draft) {
      setDraft(null)
    }
  }

  function toggleSeat(seatNumber: number) {
    clearDraft()
    setErrors((current) => {
      const nextPassengers = { ...current.passengers }
      delete nextPassengers[seatNumber]
      return {
        ...current,
        seats: undefined,
        passengers: nextPassengers,
      }
    })

    setSelectedSeats((current) => {
      if (current.includes(seatNumber)) {
        return current.filter((seat) => seat !== seatNumber)
      }

      if (current.length >= MAX_SEATS) {
        return current
      }

      return [...current, seatNumber]
    })
  }

  function addLowestAvailableSeat() {
    if (selectedSeats.length >= MAX_SEATS) {
      return
    }

    const taken = new Set(selectedSeats)
    for (let seat = 1; seat <= MAX_SEATS; seat += 1) {
      if (!taken.has(seat)) {
        clearDraft()
        setErrors((current) => ({ ...current, seats: undefined }))
        setSelectedSeats((current) => [...current, seat])
        return
      }
    }
  }

  function removeLastSeat() {
    if (sortedSeats.length === 0) {
      return
    }

    const seatToRemove = sortedSeats[sortedSeats.length - 1]
    toggleSeat(seatToRemove)
  }

  function handleClearSeats() {
    clearDraft()
    setSelectedSeats([])
    setErrors((current) => ({
      ...current,
      seats: undefined,
      passengers: undefined,
    }))
  }

  function handlePassengerNameChange(seatNumber: number, value: string) {
    clearDraft()
    setPassengerNames((current) => ({
      ...current,
      [seatNumber]: value,
    }))
    setErrors((current) => {
      if (!current.passengers?.[seatNumber]) {
        return current
      }

      const nextPassengers = { ...current.passengers }
      delete nextPassengers[seatNumber]
      return { ...current, passengers: nextPassengers }
    })
  }

  function handleBoardingChange(nextBoarding: string) {
    clearDraft()
    setBoardingStation(nextBoarding)
    setErrors((current) => ({ ...current, route: undefined }))

    const nextBoardingIndex = stops.indexOf(nextBoarding)
    const currentDestIndex = stops.indexOf(destinationStation)
    if (
      nextBoardingIndex >= 0 &&
      currentDestIndex >= 0 &&
      nextBoardingIndex >= currentDestIndex &&
      nextBoardingIndex < stops.length - 1
    ) {
      setDestinationStation(stops[stops.length - 1])
    }
  }

  function handleDestinationChange(nextDestination: string) {
    clearDraft()
    setDestinationStation(nextDestination)
    setErrors((current) => ({ ...current, route: undefined }))
  }

  function handleReset() {
    setTravelDate(defaultDate)
    setBoardingStation(initialStops.boarding)
    setDestinationStation(initialStops.destination)
    setSelectedSeats(buildInitialSeats(defaultPassengers))
    setPassengerNames({})
    setActiveCoach(0)
    setErrors({})
    setDraft(null)
  }

  function validateForm(): FormErrors {
    const nextErrors: FormErrors = {}

    if (!travelDate) {
      nextErrors.travelDate = "Select a journey date."
    } else if (!parseUtcDate(travelDate)) {
      nextErrors.travelDate = "Enter a valid journey date."
    } else if (travelDate < todayDate) {
      nextErrors.travelDate = "Choose today or a future date."
    }

    if (stops.length > 1) {
      const boardingIndex = stops.indexOf(boardingStation)
      const destIndex = stops.indexOf(destinationStation)
      if (boardingIndex === -1 || destIndex === -1 || boardingIndex >= destIndex) {
        nextErrors.route =
          "Destination station must come after the boarding station."
      }
    }

    if (sortedSeats.length === 0) {
      nextErrors.seats = "Select at least one seat."
    }

    const passengerErrors: Record<number, string> = {}
    for (const seatNumber of sortedSeats) {
      const name = (passengerNames[seatNumber] ?? "").trim()
      if (!name) {
        passengerErrors[seatNumber] = `Enter a full name for seat ${seatNumber}.`
      } else if (name.length > 80) {
        passengerErrors[seatNumber] = "Name must be 80 characters or fewer."
      }
    }

    if (Object.keys(passengerErrors).length > 0) {
      nextErrors.passengers = passengerErrors
    }

    return nextErrors
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const nextErrors = validateForm()
    if (
      nextErrors.travelDate ||
      nextErrors.route ||
      nextErrors.seats ||
      (nextErrors.passengers && Object.keys(nextErrors.passengers).length > 0)
    ) {
      setErrors(nextErrors)
      setDraft(null)
      return
    }

    setErrors({})
    setDraft({
      travelDate,
      boardingStation: boardingStation || train.route.source,
      destinationStation:
        destinationStation || train.route.destination || train.route.source,
      passengers: sortedSeats.map((seatNumber) => ({
        seatNumber,
        passengerName: (passengerNames[seatNumber] ?? "").trim(),
      })),
    })
  }

  const coachRange = COACH_RANGES[activeCoach] ?? COACH_RANGES[0]
  const coachRows = Array.from({ length: SEATS_PER_COACH / 4 }, (_, rowIdx) => {
    const first = coachRange.start + rowIdx * 4
    return [first, first + 1, first + 2, first + 3]
  })

  return (
    <form
      id={formId}
      onSubmit={handleSubmit}
      noValidate
      className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(290px,1fr)] lg:items-start"
    >
      <div className="space-y-5">
        <section className="rounded-[20px] border border-rail-100 bg-white p-5 shadow-[0_18px_45px_-38px_rgba(7,27,47,0.45)] sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-rail-950">
                Journey details
              </h2>
              <p className="mt-0.5 text-[12.5px] text-slate-500">
                Confirm your travel date and stations along this route.
              </p>
            </div>
            {offDaySummary ? (
              <span className="rounded-full border border-rail-100 bg-rail-50 px-2.5 py-1 text-[11px] font-medium text-rail-700">
                {offDaySummary}
              </span>
            ) : null}
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div className="grid gap-1.5">
              <Label htmlFor={`${formId}-date`} className={lightLabelClassName}>
                Journey date
              </Label>
              <div className="relative">
                <CalendarDays
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-rail-400"
                  strokeWidth={1.9}
                />
                <Input
                  id={`${formId}-date`}
                  name="travelDate"
                  type="date"
                  min={todayDate}
                  value={travelDate}
                  onChange={(event) => {
                    clearDraft()
                    setTravelDate(event.target.value)
                    setErrors((current) => ({
                      ...current,
                      travelDate: undefined,
                    }))
                  }}
                  aria-invalid={Boolean(errors.travelDate)}
                  aria-describedby={
                    errors.travelDate ? `${formId}-date-error` : undefined
                  }
                  className={cn(lightInputClassName, "pl-10 [color-scheme:light]")}
                />
              </div>
              {errors.travelDate ? (
                <p
                  id={`${formId}-date-error`}
                  className="text-[12px] font-medium text-red-600"
                >
                  {errors.travelDate}
                </p>
              ) : null}
            </div>

            <div className="grid gap-1.5">
              <Label
                htmlFor={`${formId}-boarding`}
                className={lightLabelClassName}
              >
                Boarding station
              </Label>
              <div className="relative">
                <MapPin
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-rail-400"
                  strokeWidth={1.9}
                />
                {hasMultipleStops ? (
                  <select
                    id={`${formId}-boarding`}
                    name="boardingStation"
                    value={boardingStation}
                    onChange={(event) =>
                      handleBoardingChange(event.target.value)
                    }
                    aria-invalid={Boolean(errors.route)}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white pr-3.5 pl-10 text-[14px] text-rail-950 shadow-[0_1px_2px_rgba(7,27,47,0.03)] outline-none transition focus:border-rail-500 focus:ring-4 focus:ring-rail-500/10 aria-invalid:border-red-400"
                  >
                    {stops.slice(0, -1).map((stop) => (
                      <option key={stop} value={stop}>
                        {stop}
                      </option>
                    ))}
                  </select>
                ) : (
                  <Input
                    id={`${formId}-boarding`}
                    value={boardingStation || train.route.source}
                    readOnly
                    className={cn(lightInputClassName, "bg-slate-50 pl-10")}
                  />
                )}
              </div>
            </div>

            <div className="grid gap-1.5">
              <Label
                htmlFor={`${formId}-destination`}
                className={lightLabelClassName}
              >
                Destination station
              </Label>
              <div className="relative">
                <MapPin
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-rail-400"
                  strokeWidth={1.9}
                />
                {hasMultipleStops ? (
                  <select
                    id={`${formId}-destination`}
                    name="destinationStation"
                    value={destinationStation}
                    onChange={(event) =>
                      handleDestinationChange(event.target.value)
                    }
                    aria-invalid={Boolean(errors.route)}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white pr-3.5 pl-10 text-[14px] text-rail-950 shadow-[0_1px_2px_rgba(7,27,47,0.03)] outline-none transition focus:border-rail-500 focus:ring-4 focus:ring-rail-500/10 aria-invalid:border-red-400"
                  >
                    {stops.slice(1).map((stop) => (
                      <option key={stop} value={stop}>
                        {stop}
                      </option>
                    ))}
                  </select>
                ) : (
                  <Input
                    id={`${formId}-destination`}
                    value={
                      destinationStation ||
                      train.route.destination ||
                      train.route.source
                    }
                    readOnly
                    className={cn(lightInputClassName, "bg-slate-50 pl-10")}
                  />
                )}
              </div>
            </div>
          </div>

          {errors.route ? (
            <p
              role="alert"
              className="mt-3 text-[12px] font-medium text-red-600"
            >
              {errors.route}
            </p>
          ) : null}

          {!runsOnSelectedDate && selectedWeekday ? (
            <div
              role="status"
              className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-[12px] text-amber-900"
            >
              <AlertTriangle
                className="mt-0.5 size-4 shrink-0 text-amber-600"
                strokeWidth={2}
              />
              <span>
                This train does not normally run on {selectedWeekday}s. You can
                still preview your booking details here, or pick another date.
              </span>
            </div>
          ) : null}
        </section>

        <section className="rounded-[20px] border border-rail-100 bg-white p-5 shadow-[0_18px_45px_-38px_rgba(7,27,47,0.45)] sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-rail-950">
                Select seats
              </h2>
              <p className="mt-0.5 text-[12.5px] text-slate-500">
                Pick specific seats from 1 to {MAX_SEATS}. Single seat class per
                departure.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 rounded-xl border border-rail-100 bg-rail-50/70 p-1">
                <button
                  type="button"
                  aria-label="Remove one seat"
                  disabled={sortedSeats.length === 0}
                  onClick={removeLastSeat}
                  className="grid size-7 place-items-center rounded-lg bg-white text-slate-600 shadow-xs transition-colors hover:text-rail-950 disabled:pointer-events-none disabled:opacity-40"
                >
                  <Minus className="size-3.5" strokeWidth={2} />
                </button>
                <span className="min-w-[66px] text-center text-[12px] font-semibold text-rail-950 tabular-nums">
                  {sortedSeats.length}{" "}
                  {sortedSeats.length === 1 ? "seat" : "seats"}
                </span>
                <button
                  type="button"
                  aria-label="Add next available seat"
                  disabled={sortedSeats.length >= MAX_SEATS}
                  onClick={addLowestAvailableSeat}
                  className="grid size-7 place-items-center rounded-lg bg-white text-slate-600 shadow-xs transition-colors hover:text-rail-950 disabled:pointer-events-none disabled:opacity-40"
                >
                  <Plus className="size-3.5" strokeWidth={2} />
                </button>
              </div>

              {sortedSeats.length > 0 ? (
                <button
                  type="button"
                  onClick={handleClearSeats}
                  className="rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-rail-950"
                >
                  Clear
                </button>
              ) : null}
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Seat ranges"
            className="mt-4 flex flex-wrap gap-1.5"
          >
            {COACH_RANGES.map((range) => {
              const selectedInRange = sortedSeats.filter(
                (seat) => seat >= range.start && seat <= range.end
              ).length
              const isActive = activeCoach === range.index

              return (
                <button
                  key={range.label}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveCoach(range.index)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-rail-500/40 focus-visible:outline-none",
                    isActive
                      ? "bg-rail-950 text-white"
                      : "border border-rail-100 bg-rail-50/70 text-slate-600 hover:border-rail-200 hover:text-rail-950"
                  )}
                >
                  <span>{range.label}</span>
                  {selectedInRange > 0 ? (
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.2 text-[10px] font-semibold tabular-nums",
                        isActive
                          ? "bg-signal-400 text-rail-950"
                          : "bg-rail-200 text-rail-900"
                      )}
                    >
                      {selectedInRange}
                    </span>
                  ) : null}
                </button>
              )
            })}
          </div>

          <div className="mt-4 rounded-2xl border border-rail-100 bg-paper/70 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-slate-500">
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-3.5 rounded border border-rail-200 bg-white" />
                  Available
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-3.5 rounded bg-rail-950 ring-2 ring-signal-400" />
                  Selected
                </span>
              </div>
              <span>Preview seat layout (live availability connects later)</span>
            </div>

            <div className="mx-auto max-w-[360px] space-y-2">
              <div className="grid grid-cols-[1fr_1fr_24px_1fr_1fr] items-center gap-2 text-center text-[10px] font-medium text-slate-400">
                <span>Window</span>
                <span>Aisle</span>
                <span />
                <span>Aisle</span>
                <span>Window</span>
              </div>

              {coachRows.map((row, rowIndex) => (
                <div
                  key={row[0]}
                  className="grid grid-cols-[1fr_1fr_24px_1fr_1fr] items-center gap-2"
                >
                  {row.slice(0, 2).map((seatNumber) => {
                    const isSelected = selectedSeats.includes(seatNumber)
                    return (
                      <button
                        key={seatNumber}
                        type="button"
                        aria-pressed={isSelected}
                        aria-label={`Seat ${seatNumber}`}
                        onClick={() => toggleSeat(seatNumber)}
                        className={cn(
                          "h-10 rounded-xl font-mono text-[13px] font-semibold tabular-nums transition-all focus-visible:ring-2 focus-visible:ring-rail-500/50 focus-visible:outline-none",
                          isSelected
                            ? "bg-rail-950 text-white shadow-sm ring-2 ring-signal-400"
                            : "border border-rail-200 bg-white text-rail-900 hover:border-rail-400 hover:bg-rail-50"
                        )}
                      >
                        {seatNumber}
                      </button>
                    )
                  })}

                  <span className="text-center font-mono text-[10px] text-slate-400 tabular-nums">
                    R{activeCoach * 5 + rowIndex + 1}
                  </span>

                  {row.slice(2, 4).map((seatNumber) => {
                    const isSelected = selectedSeats.includes(seatNumber)
                    return (
                      <button
                        key={seatNumber}
                        type="button"
                        aria-pressed={isSelected}
                        aria-label={`Seat ${seatNumber}`}
                        onClick={() => toggleSeat(seatNumber)}
                        className={cn(
                          "h-10 rounded-xl font-mono text-[13px] font-semibold tabular-nums transition-all focus-visible:ring-2 focus-visible:ring-rail-500/50 focus-visible:outline-none",
                          isSelected
                            ? "bg-rail-950 text-white shadow-sm ring-2 ring-signal-400"
                            : "border border-rail-200 bg-white text-rail-900 hover:border-rail-400 hover:bg-rail-50"
                        )}
                      >
                        {seatNumber}
                      </button>
                    )
                  })}
                </div>
              ))}
            </div>
          </div>

          {errors.seats ? (
            <p
              role="alert"
              className="mt-3 text-[12px] font-medium text-red-600"
            >
              {errors.seats}
            </p>
          ) : null}
        </section>

        <section className="rounded-[20px] border border-rail-100 bg-white p-5 shadow-[0_18px_45px_-38px_rgba(7,27,47,0.45)] sm:p-6">
          <div>
            <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-rail-950">
              Passenger information
            </h2>
            <p className="mt-0.5 text-[12.5px] text-slate-500">
              Enter the passenger name to print on the ticket for each selected
              seat.
            </p>
          </div>

          {sortedSeats.length > 0 ? (
            <div className="mt-4 space-y-3">
              {sortedSeats.map((seatNumber, index) => {
                const fieldId = `${formId}-seat-${seatNumber}-name`
                const fieldError = errors.passengers?.[seatNumber]

                return (
                  <div
                    key={seatNumber}
                    className="rounded-2xl border border-rail-100 bg-paper/55 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex h-6 items-center rounded-md bg-rail-950 px-2 font-mono text-[11.5px] font-semibold text-white tabular-nums">
                          Seat {seatNumber}
                        </span>
                        <span className="text-[12.5px] font-medium text-slate-600">
                          Passenger {index + 1}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleSeat(seatNumber)}
                        aria-label={`Remove seat ${seatNumber}`}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11.5px] font-medium text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="size-3.5" strokeWidth={1.9} />
                        Remove
                      </button>
                    </div>

                    <div className="mt-3 grid gap-1.5">
                      <Label htmlFor={fieldId} className={lightLabelClassName}>
                        Full name
                      </Label>
                      <div className="relative">
                        <UserRound
                          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-rail-400"
                          strokeWidth={1.9}
                        />
                        <Input
                          id={fieldId}
                          name={`passengerName_${seatNumber}`}
                          type="text"
                          value={passengerNames[seatNumber] ?? ""}
                          onChange={(event) =>
                            handlePassengerNameChange(
                              seatNumber,
                              event.target.value
                            )
                          }
                          placeholder={`Passenger name for seat ${seatNumber}`}
                          autoComplete="name"
                          maxLength={80}
                          required
                          aria-invalid={Boolean(fieldError)}
                          aria-describedby={
                            fieldError ? `${fieldId}-error` : undefined
                          }
                          className={cn(lightInputClassName, "pl-10")}
                        />
                      </div>
                      {fieldError ? (
                        <p
                          id={`${fieldId}-error`}
                          className="text-[12px] font-medium text-red-600"
                        >
                          {fieldError}
                        </p>
                      ) : null}
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="mt-4 rounded-2xl border border-dashed border-rail-200 bg-rail-50/50 px-4 py-6 text-center">
              <p className="text-[13px] font-medium text-rail-950">
                No seats selected
              </p>
              <p className="mt-1 text-[12px] text-slate-500">
                Choose one or more seats in the seat layout above to enter
                passenger names.
              </p>
            </div>
          )}
        </section>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-6">
        <section className="rounded-[20px] border border-rail-100 bg-white p-5 shadow-[0_18px_45px_-38px_rgba(7,27,47,0.45)] sm:p-6">
          <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-rail-950">
            Booking summary
          </h2>

          <dl className="mt-4 space-y-2.5 text-[13px]">
            <div className="flex items-start justify-between gap-3">
              <dt className="text-slate-500">Train</dt>
              <dd className="text-right font-semibold text-rail-950">
                {train.name}{" "}
                <span className="font-mono text-[11px] font-medium text-rail-600">
                  ({train.code})
                </span>
              </dd>
            </div>

            <div className="flex items-start justify-between gap-3">
              <dt className="text-slate-500">Route</dt>
              <dd className="text-right font-medium text-rail-950">
                {boardingStation || train.route.source} →{" "}
                {destinationStation ||
                  train.route.destination ||
                  train.route.source}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-3">
              <dt className="text-slate-500">Journey date</dt>
              <dd className="font-medium text-rail-950">
                {formatDateLabel(travelDate)}
              </dd>
            </div>

            <div className="flex items-start justify-between gap-3">
              <dt className="text-slate-500">Selected seats</dt>
              <dd className="flex max-w-[190px] flex-wrap justify-end gap-1">
                {sortedSeats.length > 0 ? (
                  sortedSeats.map((seat) => (
                    <span
                      key={seat}
                      className="rounded-md border border-rail-200 bg-rail-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-rail-800 tabular-nums"
                    >
                      #{seat}
                    </span>
                  ))
                ) : (
                  <span className="text-slate-400">None</span>
                )}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-3">
              <dt className="text-slate-500">Passengers</dt>
              <dd className="font-medium text-rail-950 tabular-nums">
                {sortedSeats.length}
              </dd>
            </div>
          </dl>

          <div className="my-4 border-t border-dashed border-rail-200" />

          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[12.5px] font-medium text-slate-600">
              Total fare
            </span>
            <span className="text-right text-[12.5px] font-semibold text-rail-800">
              Calculated at checkout
            </span>
          </div>
          <p className="mt-1 text-[11.5px] leading-relaxed text-slate-500">
            Fares are computed server-side from the route fare. Submitting this
            form previews your details locally without saving to the server.
          </p>

          <div className="mt-5 flex flex-col gap-2">
            <Button
              type="submit"
              className="h-11 w-full rounded-xl bg-rail-950 text-[13.5px] font-semibold text-white hover:bg-rail-800"
            >
              Review booking details
            </Button>

            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleReset}
                className="h-10 rounded-xl border-rail-200 bg-white text-[12.5px] font-semibold text-rail-900 hover:bg-rail-50 hover:text-rail-950"
              >
                <RotateCcw className="size-3.5" strokeWidth={2} />
                Reset
              </Button>

              <Link
                href={backHref}
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "h-10 rounded-xl border-rail-200 bg-white text-[12.5px] font-semibold text-rail-900 hover:bg-rail-50 hover:text-rail-950"
                )}
              >
                Change train
              </Link>
            </div>
          </div>
        </section>

        {draft ? (
          <section
            role="status"
            aria-live="polite"
            className="rounded-[20px] border border-emerald-200 bg-emerald-50/85 p-5 text-emerald-950"
          >
            <div className="flex items-start gap-2.5">
              <CheckCircle2
                className="mt-0.5 size-5 shrink-0 text-emerald-700"
                strokeWidth={2}
              />
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold">
                  Booking details ready (preview only)
                </p>
                <p className="mt-0.5 text-[12px] leading-relaxed text-emerald-900/80">
                  No API request was sent and nothing was saved yet.
                </p>

                <dl className="mt-3 space-y-1.5 border-t border-emerald-200/80 pt-3 text-[12px]">
                  <div className="flex justify-between gap-2">
                    <dt className="text-emerald-800">Date</dt>
                    <dd className="font-semibold">
                      {formatDateLabel(draft.travelDate)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-emerald-800">Route</dt>
                    <dd className="text-right font-semibold">
                      {draft.boardingStation} → {draft.destinationStation}
                    </dd>
                  </div>
                </dl>

                <ul className="mt-3 space-y-1 border-t border-emerald-200/80 pt-3 text-[12px]">
                  {draft.passengers.map((passenger) => (
                    <li
                      key={passenger.seatNumber}
                      className="flex items-center justify-between gap-2"
                    >
                      <span className="font-mono font-semibold tabular-nums">
                        Seat #{passenger.seatNumber}
                      </span>
                      <span className="truncate font-medium">
                        {passenger.passengerName}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        ) : null}
      </aside>
    </form>
  )
}
