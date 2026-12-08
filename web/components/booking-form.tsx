"use client"

import {
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react"
import Link from "next/link"
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  DoorOpen,
  Info,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  Trash2,
  UserRound,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { offDayLabel, shortDuration, stopLabel } from "@/lib/train-format"
import type { TrainSearchResult } from "@/lib/trains"
import { cn } from "@/lib/utils"

const MAX_SEATS = 100
const SEATS_PER_COACH = 50
const COACHES = [
  { id: "A", label: "Coach A", rangeLabel: "1–50", start: 1, end: 50 },
  { id: "B", label: "Coach B", rangeLabel: "51–100", start: 51, end: 100 },
] as const

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const

const STEPS = [
  { id: "seats", number: 1, label: "Seats" },
  { id: "passengers", number: 2, label: "Passengers" },
  { id: "payment", number: 3, label: "Payment" },
  { id: "ticket", number: 4, label: "Ticket" },
] as const

const headerDateFormatter = new Intl.DateTimeFormat("en", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
})

const summaryDateFormatter = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeZone: "UTC",
})

const lightInputClassName =
  "h-11 rounded-xl border-slate-200 bg-white px-3.5 text-[14px] text-rail-950 shadow-[0_1px_2px_rgba(7,27,47,0.03)] placeholder:text-slate-400 focus-visible:border-rail-500 focus-visible:ring-4 focus-visible:ring-rail-500/10 disabled:bg-slate-50 disabled:text-slate-500 aria-invalid:border-red-400 aria-invalid:ring-4 aria-invalid:ring-red-500/10"

const lightLabelClassName =
  "text-[13px] font-semibold tracking-[-0.01em] text-rail-950"

type ActiveStep = "seats" | "passengers"

type BookingFormProps = {
  train: TrainSearchResult
  defaultDate?: string
  defaultFrom?: string
  defaultTo?: string
  defaultPassengers?: number
  defaultFirstPassengerName?: string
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

type CarriageColumn = {
  columnNumber: number
  slots: [number | null, number | null, number | null, number | null]
}

function getTodayUtcDate() {
  return new Date().toISOString().slice(0, 10)
}

function parseUtcDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null
  }

  const date = new Date(`${value}T00:00:00.000Z`)
  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    return null
  }

  return date
}

function formatHeaderDate(value: string) {
  const date = parseUtcDate(value)
  return date ? headerDateFormatter.format(date) : null
}

function formatSummaryDate(value: string) {
  const date = parseUtcDate(value)
  return date ? summaryDateFormatter.format(date) : value || "Not selected"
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
  const destinationIndex = toIndex > boardingIndex ? toIndex : stops.length - 1

  return {
    boarding: stops[boardingIndex],
    destination: stops[destinationIndex],
  }
}

function buildInitialSeats(count: number) {
  const clamped = Math.min(Math.max(count, 1), MAX_SEATS)
  return Array.from({ length: clamped }, (_, index) => index + 1)
}

function buildCarriageColumns(startSeat: number): CarriageColumn[] {
  const columns: CarriageColumn[] = [
    {
      columnNumber: 1,
      slots: [startSeat, startSeat + 1, null, null],
    },
  ]

  let cursor = startSeat + 2
  for (let col = 2; col <= 13; col += 1) {
    columns.push({
      columnNumber: col,
      slots: [cursor, cursor + 1, cursor + 2, cursor + 3],
    })
    cursor += 4
  }

  return columns
}

function seatCoachTag(seatNumber: number) {
  return seatNumber <= SEATS_PER_COACH ? `A-${seatNumber}` : `B-${seatNumber}`
}

function seatPositionText(slotIndex: number) {
  return slotIndex === 0 || slotIndex === 3 ? "window" : "aisle"
}

export function BookingForm({
  train,
  defaultDate = "",
  defaultFrom = "",
  defaultTo = "",
  defaultPassengers = 1,
  defaultFirstPassengerName = "",
  backHref,
}: BookingFormProps) {
  const formId = useId()
  const stops = train.route.stops
  const initialStops = resolveInitialStops(stops, defaultFrom, defaultTo)
  const hasMultipleStops = stops.length > 2
  const todayDate = getTodayUtcDate()
  const initialFirstName = defaultFirstPassengerName.trim()

  const [activeStep, setActiveStep] = useState<ActiveStep>("seats")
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
  const [firstPassengerEdited, setFirstPassengerEdited] = useState(false)
  const [activeCoachIndex, setActiveCoachIndex] = useState(0)
  const [errors, setErrors] = useState<FormErrors>({})
  const [draft, setDraft] = useState<BookingDraft | null>(null)
  const seatButtonRefs = useRef<Record<number, HTMLButtonElement | null>>({})

  const sortedSeats = [...selectedSeats].sort((a, b) => a - b)
  const activeCoach = COACHES[activeCoachIndex] ?? COACHES[0]
  const carriageColumns = buildCarriageColumns(activeCoach.start)

  const parsedDate = parseUtcDate(travelDate)
  const selectedWeekday = parsedDate ? WEEKDAYS[parsedDate.getUTCDay()] : null
  const runsOnSelectedDate =
    !selectedWeekday ||
    train.runningDays.length === 0 ||
    train.runningDays.some(
      (day) => day.toLowerCase() === selectedWeekday.toLowerCase()
    )
  const offDaySummary = offDayLabel(train.runningDays)
  const headerDateText = formatHeaderDate(travelDate)

  function getPassengerInputValue(seatNumber: number, index: number) {
    if (Object.prototype.hasOwnProperty.call(passengerNames, seatNumber)) {
      return passengerNames[seatNumber] ?? ""
    }

    if (index === 0 && !firstPassengerEdited) {
      return initialFirstName
    }

    return ""
  }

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

  function handlePassengerNameChange(
    seatNumber: number,
    index: number,
    value: string
  ) {
    clearDraft()
    if (index === 0) {
      setFirstPassengerEdited(true)
    }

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
    setActiveStep("seats")
    setTravelDate(defaultDate)
    setBoardingStation(initialStops.boarding)
    setDestinationStation(initialStops.destination)
    setSelectedSeats(buildInitialSeats(defaultPassengers))
    setPassengerNames({})
    setFirstPassengerEdited(false)
    setActiveCoachIndex(0)
    setErrors({})
    setDraft(null)
  }

  function handleContinueToPassengers() {
    if (sortedSeats.length === 0) {
      setErrors((current) => ({
        ...current,
        seats: "Select at least one seat before continuing.",
      }))
      return
    }

    setErrors((current) => ({ ...current, seats: undefined }))
    setActiveStep("passengers")
  }

  function handleSeatKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    colIndex: number,
    slotIndex: number
  ) {
    let nextCol = colIndex
    let nextSlot = slotIndex

    switch (event.key) {
      case "ArrowRight":
        nextCol = Math.min(carriageColumns.length - 1, colIndex + 1)
        break
      case "ArrowLeft":
        nextCol = Math.max(0, colIndex - 1)
        break
      case "ArrowDown":
        nextSlot = Math.min(3, slotIndex + 1)
        break
      case "ArrowUp":
        nextSlot = Math.max(0, slotIndex - 1)
        break
      default:
        return
    }

    event.preventDefault()

    const candidate = carriageColumns[nextCol]?.slots[nextSlot]
    if (candidate !== null && candidate !== undefined) {
      seatButtonRefs.current[candidate]?.focus()
      return
    }

    if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      const fallback = carriageColumns[nextCol]?.slots.find(
        (seat): seat is number => seat !== null
      )
      if (fallback !== undefined) {
        seatButtonRefs.current[fallback]?.focus()
      }
    }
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
      if (
        boardingIndex === -1 ||
        destIndex === -1 ||
        boardingIndex >= destIndex
      ) {
        nextErrors.route =
          "Destination station must come after the boarding station."
      }
    }

    if (sortedSeats.length === 0) {
      nextErrors.seats = "Select at least one seat."
    }

    const passengerErrors: Record<number, string> = {}
    sortedSeats.forEach((seatNumber, index) => {
      const name = getPassengerInputValue(seatNumber, index).trim()
      if (!name) {
        passengerErrors[seatNumber] =
          `Enter a full name for seat ${seatNumber}.`
      } else if (name.length > 80) {
        passengerErrors[seatNumber] = "Name must be 80 characters or fewer."
      }
    })

    if (Object.keys(passengerErrors).length > 0) {
      nextErrors.passengers = passengerErrors
    }

    return nextErrors
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (activeStep === "seats") {
      handleContinueToPassengers()
      return
    }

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
      passengers: sortedSeats.map((seatNumber, index) => ({
        seatNumber,
        passengerName: getPassengerInputValue(seatNumber, index).trim(),
      })),
    })
  }

  const selectedCoaches = COACHES.filter((coach) =>
    sortedSeats.some((seat) => seat >= coach.start && seat <= coach.end)
  )
    .map((coach) => coach.label)
    .join(", ")

  return (
    <div>
      <nav
        aria-label="Booking steps"
        className="mb-6 flex flex-wrap items-center gap-2 border-b border-rail-100 pb-4"
      >
        {STEPS.map((step, index) => {
          const isCurrent = step.id === activeStep
          const isCompleted = activeStep === "passengers" && step.id === "seats"
          const isInteractive = step.id === "seats" || step.id === "passengers"

          return (
            <div key={step.id} className="flex items-center gap-2">
              {index > 0 ? (
                <span className="hidden h-px w-6 bg-rail-200 sm:block" />
              ) : null}
              <button
                type="button"
                disabled={!isInteractive}
                onClick={() => {
                  if (step.id === "seats") {
                    setActiveStep("seats")
                  } else if (step.id === "passengers") {
                    handleContinueToPassengers()
                  }
                }}
                aria-current={isCurrent ? "step" : undefined}
                className={cn(
                  "inline-flex items-center gap-2 border-b-2 pb-1.5 text-[12.5px] font-medium transition-colors",
                  isCurrent
                    ? "border-rail-950 font-semibold text-rail-950"
                    : isCompleted
                      ? "border-transparent text-rail-700 hover:text-rail-950"
                      : "border-transparent text-slate-400",
                  !isInteractive && "cursor-default"
                )}
              >
                <span
                  className={cn(
                    "grid size-5 place-items-center rounded-full text-[11px] font-semibold tabular-nums",
                    isCurrent
                      ? "border border-rail-950 bg-rail-950 text-white"
                      : isCompleted
                        ? "border border-rail-600 bg-rail-50 text-rail-700"
                        : "border border-slate-300 text-slate-400"
                  )}
                >
                  {isCompleted ? (
                    <Check className="size-3" strokeWidth={2.5} />
                  ) : (
                    step.number
                  )}
                </span>
                <span>{step.label}</span>
              </button>
            </div>
          )
        })}
      </nav>

      <form
        id={formId}
        onSubmit={handleSubmit}
        noValidate
        className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start"
      >
        <div className="min-w-0 space-y-5">
          <div>
            <Link
              href={backHref}
              className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-rail-700 transition-colors hover:text-rail-950 focus-visible:ring-2 focus-visible:ring-rail-500/40 focus-visible:outline-none"
            >
              <ArrowLeft className="size-3.5" strokeWidth={2} />
              Back to results
            </Link>

            <h1 className="mt-2.5 text-[28px] leading-tight font-semibold tracking-[-0.03em] text-rail-950 sm:text-[32px]">
              {train.name}
            </h1>
            <p className="mt-1 text-[13px] text-slate-500">
              Train #{train.code}
              {headerDateText ? ` · ${headerDateText}` : ""}
              {train.trainType ? ` · ${train.trainType}` : ""}
            </p>
          </div>

          <section className="rounded-2xl border border-rail-100 bg-white p-5 shadow-[0_12px_32px_-28px_rgba(7,27,47,0.35)]">
            <div className="flex items-center gap-3 sm:gap-5">
              <div className="min-w-[84px] shrink-0 sm:min-w-[110px]">
                {train.sourceCode ? (
                  <p className="text-[11px] font-semibold tracking-[0.04em] text-slate-500 uppercase">
                    {train.sourceCode}
                  </p>
                ) : null}
                <p className="mt-0.5 text-[26px] leading-none font-semibold tracking-[-0.03em] text-rail-950 tabular-nums sm:text-[28px]">
                  {train.departureTime ?? "--:--"}
                </p>
                <p className="mt-1.5 text-[12px] text-slate-500">
                  {train.route.source}
                </p>
              </div>

              <div className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
                <span className="flex items-center gap-1 text-[11.5px] whitespace-nowrap text-slate-500">
                  <Clock className="size-3 shrink-0 text-rail-500" />
                  {shortDuration(train.duration) ?? "Not scheduled"} ·{" "}
                  {stopLabel(train.route.stops)}
                </span>
                <div className="flex w-full items-center gap-1.5">
                  <span className="size-2 shrink-0 rounded-full border-2 border-rail-600 bg-white" />
                  <span className="h-px flex-1 bg-rail-200" />
                  <span className="size-2 shrink-0 rounded-full bg-rail-600" />
                </div>
              </div>

              <div className="min-w-[84px] shrink-0 text-right sm:min-w-[110px]">
                {train.destinationCode ? (
                  <p className="text-[11px] font-semibold tracking-[0.04em] text-slate-500 uppercase">
                    {train.destinationCode}
                  </p>
                ) : null}
                <p className="mt-0.5 text-[26px] leading-none font-semibold tracking-[-0.03em] text-rail-950 tabular-nums sm:text-[28px]">
                  {train.arrivalTime ?? "--:--"}
                </p>
                <p className="mt-1.5 text-[12px] text-slate-500">
                  {train.route.destination ?? "Destination not set"}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-rail-100 pt-3 text-[11.5px] text-slate-500">
              <span>
                Departs {boardingStation || train.route.source} · Arrives{" "}
                {destinationStation || train.route.destination || "destination"}
              </span>
              {offDaySummary ? <span>{offDaySummary}</span> : null}
            </div>
          </section>

          {activeStep === "seats" ? (
            <>
              <section>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-rail-950">
                    Choose a coach
                  </h2>
                  <span className="text-[12px] text-slate-500">
                    Single seat class · 100 seats per departure
                  </span>
                </div>

                <div className="mt-2.5 flex flex-wrap gap-2.5">
                  {COACHES.map((coach, index) => {
                    const isSelectedCoach = activeCoachIndex === index
                    const selectedInCoach = sortedSeats.filter(
                      (seat) => seat >= coach.start && seat <= coach.end
                    ).length

                    return (
                      <button
                        key={coach.id}
                        type="button"
                        onClick={() => setActiveCoachIndex(index)}
                        aria-pressed={isSelectedCoach}
                        className={cn(
                          "min-w-[128px] rounded-xl border px-3.5 py-2.5 text-left transition-all focus-visible:ring-2 focus-visible:ring-rail-500/40 focus-visible:outline-none",
                          isSelectedCoach
                            ? "border-rail-700 bg-rail-50/70 ring-1 ring-rail-700"
                            : "border-rail-100 bg-white hover:border-rail-300"
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-semibold text-rail-950">
                            {coach.label}
                          </span>
                          {selectedInCoach > 0 ? (
                            <span className="rounded-full bg-rail-950 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white tabular-nums">
                              {selectedInCoach}
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-0.5 text-[11.5px] text-slate-500">
                          Seats {coach.rangeLabel} · 50 free
                        </p>
                      </button>
                    )
                  })}
                </div>
              </section>

              <section className="rounded-2xl border border-rail-100 bg-white p-5 shadow-[0_12px_32px_-28px_rgba(7,27,47,0.35)]">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-[15px] font-semibold text-rail-950">
                      {activeCoach.label} · Seats {activeCoach.rangeLabel}
                    </h2>
                    <p className="mt-0.5 text-[12px] text-slate-500">
                      2 + 2 seating · 50 seats
                    </p>
                  </div>

                  <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-rail-700">
                    <ArrowLeft className="size-3.5" strokeWidth={2} />
                    Direction of travel · front of train
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-4 text-[12px] text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="grid size-4 place-items-center rounded border border-rail-200 bg-white text-[9px] text-slate-400">
                      1
                    </span>
                    Available
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="grid size-4 place-items-center rounded bg-rail-950 text-white">
                      <Check className="size-2.5" strokeWidth={2.5} />
                    </span>
                    Your seat
                  </span>
                </div>

                <div className="mt-4">
                  <p className="mb-1.5 text-[11px] font-medium text-slate-400">
                    Window
                  </p>

                  <div className="overflow-x-auto pb-1">
                    <div className="inline-flex min-w-full items-stretch gap-3 rounded-[26px] border border-rail-100 bg-paper/45 p-3.5">
                      <div className="flex w-10 shrink-0 flex-col justify-between gap-2">
                        <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-rail-200 bg-white/70 px-1 py-2 text-[10px] text-slate-400">
                          <DoorOpen className="size-3.5" strokeWidth={1.7} />
                          <span className="mt-0.5">Door</span>
                        </div>
                        <div className="flex h-[72px] items-center justify-center rounded-xl border border-rail-100 bg-slate-100/80 text-[10.5px] font-medium text-slate-500">
                          WC
                        </div>
                      </div>

                      <div className="flex flex-1 items-center justify-between gap-1.5">
                        {carriageColumns.map((column, colIndex) => (
                          <div
                            key={column.columnNumber}
                            className="flex flex-col items-center gap-1.5"
                          >
                            {column.slots
                              .slice(0, 2)
                              .map((seatNumber, slotOffset) => {
                                if (seatNumber === null) {
                                  return (
                                    <span
                                      key={`empty-${column.columnNumber}-${slotOffset}`}
                                      aria-hidden="true"
                                      className="size-9 rounded-lg border border-dashed border-slate-200 bg-slate-100/60"
                                    />
                                  )
                                }

                                const isSelected =
                                  selectedSeats.includes(seatNumber)
                                const posLabel = seatPositionText(slotOffset)

                                return (
                                  <button
                                    key={seatNumber}
                                    ref={(element) => {
                                      seatButtonRefs.current[seatNumber] =
                                        element
                                    }}
                                    type="button"
                                    aria-pressed={isSelected}
                                    aria-label={`Seat ${seatNumber}, ${posLabel}, ${isSelected ? "selected" : "available"}`}
                                    onClick={() => toggleSeat(seatNumber)}
                                    onKeyDown={(event) =>
                                      handleSeatKeyDown(
                                        event,
                                        colIndex,
                                        slotOffset
                                      )
                                    }
                                    className={cn(
                                      "flex size-9 flex-col items-center justify-center rounded-lg font-mono text-[11px] font-semibold tabular-nums transition-all focus-visible:ring-2 focus-visible:ring-rail-500/60 focus-visible:outline-none",
                                      isSelected
                                        ? "bg-rail-950 text-white shadow-xs ring-2 ring-signal-400"
                                        : "border border-rail-200 bg-white text-rail-900 hover:border-rail-400 hover:bg-rail-50"
                                    )}
                                  >
                                    {isSelected ? (
                                      <Check
                                        className="size-2.5 text-signal-300"
                                        strokeWidth={2.75}
                                      />
                                    ) : null}
                                    <span className="leading-none">
                                      {seatNumber}
                                    </span>
                                  </button>
                                )
                              })}

                            <span className="py-0.5 font-mono text-[10px] text-slate-400 tabular-nums">
                              {column.columnNumber}
                            </span>

                            {column.slots
                              .slice(2, 4)
                              .map((seatNumber, slotOffset) => {
                                const slotIndex = slotOffset + 2
                                if (seatNumber === null) {
                                  return (
                                    <span
                                      key={`empty-${column.columnNumber}-${slotIndex}`}
                                      aria-hidden="true"
                                      className="size-9 rounded-lg border border-dashed border-slate-200 bg-slate-100/60"
                                    />
                                  )
                                }

                                const isSelected =
                                  selectedSeats.includes(seatNumber)
                                const posLabel = seatPositionText(slotIndex)

                                return (
                                  <button
                                    key={seatNumber}
                                    ref={(element) => {
                                      seatButtonRefs.current[seatNumber] =
                                        element
                                    }}
                                    type="button"
                                    aria-pressed={isSelected}
                                    aria-label={`Seat ${seatNumber}, ${posLabel}, ${isSelected ? "selected" : "available"}`}
                                    onClick={() => toggleSeat(seatNumber)}
                                    onKeyDown={(event) =>
                                      handleSeatKeyDown(
                                        event,
                                        colIndex,
                                        slotIndex
                                      )
                                    }
                                    className={cn(
                                      "flex size-9 flex-col items-center justify-center rounded-lg font-mono text-[11px] font-semibold tabular-nums transition-all focus-visible:ring-2 focus-visible:ring-rail-500/60 focus-visible:outline-none",
                                      isSelected
                                        ? "bg-rail-950 text-white shadow-xs ring-2 ring-signal-400"
                                        : "border border-rail-200 bg-white text-rail-900 hover:border-rail-400 hover:bg-rail-50"
                                    )}
                                  >
                                    {isSelected ? (
                                      <Check
                                        className="size-2.5 text-signal-300"
                                        strokeWidth={2.75}
                                      />
                                    ) : null}
                                    <span className="leading-none">
                                      {seatNumber}
                                    </span>
                                  </button>
                                )
                              })}
                          </div>
                        ))}
                      </div>

                      <div className="flex w-10 shrink-0 flex-col justify-between gap-2">
                        <div className="flex h-[72px] items-center justify-center rounded-xl border border-rail-100 bg-slate-100/80 text-[10.5px] font-medium text-slate-500">
                          WC
                        </div>
                        <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-rail-200 bg-white/70 px-1 py-2 text-[10px] text-slate-400">
                          <DoorOpen className="size-3.5" strokeWidth={1.7} />
                          <span className="mt-0.5">Door</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <p className="mt-1.5 text-[11px] font-medium text-slate-400">
                    Window
                  </p>
                </div>

                <p className="mt-3 flex items-center gap-1.5 text-[11.5px] text-slate-500">
                  <Info className="size-3.5 shrink-0 text-slate-400" />
                  Keyboard: arrow keys move between seats, Space or Enter
                  selects.
                </p>

                {errors.seats ? (
                  <p
                    role="alert"
                    className="mt-3 text-[12px] font-medium text-red-600"
                  >
                    {errors.seats}
                  </p>
                ) : null}
              </section>
            </>
          ) : (
            <div className="space-y-5">
              <section className="rounded-2xl border border-rail-100 bg-white p-5 shadow-[0_12px_32px_-28px_rgba(7,27,47,0.35)]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-[15px] font-semibold text-rail-950">
                      Journey information
                    </h2>
                    <p className="mt-0.5 text-[12px] text-slate-500">
                      Confirm your travel date and stations before reviewing.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveStep("seats")}
                    className="inline-flex items-center gap-1 text-[12px] font-semibold text-rail-700 hover:text-rail-950"
                  >
                    <ArrowLeft className="size-3.5" />
                    Edit seats
                  </button>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  <div className="grid gap-1.5">
                    <Label
                      htmlFor={`${formId}-date`}
                      className={lightLabelClassName}
                    >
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
                        className={cn(
                          lightInputClassName,
                          "pl-10 [color-scheme:light]"
                        )}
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
                          className="h-11 w-full rounded-xl border border-slate-200 bg-white pr-3.5 pl-10 text-[14px] text-rail-950 shadow-[0_1px_2px_rgba(7,27,47,0.03)] transition outline-none focus:border-rail-500 focus:ring-4 focus:ring-rail-500/10 aria-invalid:border-red-400"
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
                          className={cn(
                            lightInputClassName,
                            "bg-slate-50 pl-10"
                          )}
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
                          className="h-11 w-full rounded-xl border border-slate-200 bg-white pr-3.5 pl-10 text-[14px] text-rail-950 shadow-[0_1px_2px_rgba(7,27,47,0.03)] transition outline-none focus:border-rail-500 focus:ring-4 focus:ring-rail-500/10 aria-invalid:border-red-400"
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
                          className={cn(
                            lightInputClassName,
                            "bg-slate-50 pl-10"
                          )}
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
                      This train does not normally run on {selectedWeekday}s.
                      You can still preview your booking details here, or pick
                      another date.
                    </span>
                  </div>
                ) : null}
              </section>

              <section className="rounded-2xl border border-rail-100 bg-white p-5 shadow-[0_12px_32px_-28px_rgba(7,27,47,0.35)]">
                <div>
                  <h2 className="text-[15px] font-semibold text-rail-950">
                    Passenger information
                  </h2>
                  <p className="mt-0.5 text-[12px] text-slate-500">
                    Passenger 1 defaults to your signed-in account name and can
                    be changed. Enter names for all remaining seats.
                  </p>
                </div>

                {sortedSeats.length > 0 ? (
                  <div className="mt-4 space-y-3">
                    {sortedSeats.map((seatNumber, index) => {
                      const fieldId = `${formId}-seat-${seatNumber}-name`
                      const fieldError = errors.passengers?.[seatNumber]
                      const isFirst = index === 0
                      const currentName = getPassengerInputValue(
                        seatNumber,
                        index
                      )

                      return (
                        <div
                          key={seatNumber}
                          className="rounded-xl border border-rail-100 bg-paper/55 p-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="inline-flex h-6 items-center rounded-md bg-rail-950 px-2 font-mono text-[11px] font-semibold text-white tabular-nums">
                                {seatCoachTag(seatNumber)}
                              </span>
                              <span className="text-[12.5px] font-semibold text-rail-950">
                                Passenger {index + 1}
                              </span>
                              {isFirst && initialFirstName ? (
                                <span className="rounded-full bg-rail-100 px-2 py-0.5 text-[10.5px] font-medium text-rail-700">
                                  Signed-in passenger
                                </span>
                              ) : null}
                            </div>

                            {sortedSeats.length > 1 ? (
                              <button
                                type="button"
                                onClick={() => toggleSeat(seatNumber)}
                                aria-label={`Remove seat ${seatNumber}`}
                                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11.5px] font-medium text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700"
                              >
                                <Trash2
                                  className="size-3.5"
                                  strokeWidth={1.9}
                                />
                                Remove
                              </button>
                            ) : null}
                          </div>

                          <div className="mt-3 grid gap-1.5">
                            <Label
                              htmlFor={fieldId}
                              className={lightLabelClassName}
                            >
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
                                value={currentName}
                                onChange={(event) =>
                                  handlePassengerNameChange(
                                    seatNumber,
                                    index,
                                    event.target.value
                                  )
                                }
                                placeholder={
                                  isFirst
                                    ? "Primary passenger full name"
                                    : `Passenger ${index + 1} full name`
                                }
                                autoComplete={isFirst ? "name" : "off"}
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
                  <div className="mt-4 rounded-xl border border-dashed border-rail-200 bg-rail-50/50 px-4 py-6 text-center">
                    <p className="text-[13px] font-medium text-rail-950">
                      No seats selected
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setActiveStep("seats")}
                      className="mt-3 h-9 rounded-lg border-rail-200 bg-white text-[12px] font-semibold text-rail-900 hover:bg-rail-50"
                    >
                      Choose seats
                    </Button>
                  </div>
                )}
              </section>
            </div>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-6">
          <section className="rounded-2xl border border-rail-100 bg-white p-5 shadow-[0_12px_32px_-28px_rgba(7,27,47,0.35)]">
            <h2 className="text-[15px] font-semibold text-rail-950">
              Your booking
            </h2>

            <div className="mt-3 flex items-center gap-2 rounded-lg border border-rail-100 bg-paper px-3 py-2 text-[11.5px] text-slate-600">
              <Clock className="size-3.5 shrink-0 text-rail-500" />
              <span>
                Seats held for <strong className="text-rail-950">10:00</strong>{" "}
                once booking starts
              </span>
            </div>

            <div className="mt-4 flex items-center justify-between gap-3 border-b border-rail-100 pb-4">
              <div>
                <p className="text-[13.5px] font-semibold text-rail-950">
                  Passengers
                </p>
                <p className="text-[11.5px] text-slate-500">
                  Subject to seat availability
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Remove one passenger"
                  disabled={sortedSeats.length === 0}
                  onClick={removeLastSeat}
                  className="grid size-8 place-items-center rounded-full border border-slate-200 bg-white text-slate-600 transition-colors hover:border-rail-300 hover:text-rail-950 disabled:pointer-events-none disabled:opacity-35"
                >
                  <Minus className="size-3.5" strokeWidth={2} />
                </button>
                <span className="min-w-[20px] text-center text-[14px] font-semibold text-rail-950 tabular-nums">
                  {sortedSeats.length}
                </span>
                <button
                  type="button"
                  aria-label="Add one passenger"
                  disabled={sortedSeats.length >= MAX_SEATS}
                  onClick={addLowestAvailableSeat}
                  className="grid size-8 place-items-center rounded-full border border-slate-200 bg-white text-slate-600 transition-colors hover:border-rail-300 hover:text-rail-950 disabled:pointer-events-none disabled:opacity-35"
                >
                  <Plus className="size-3.5" strokeWidth={2} />
                </button>
              </div>
            </div>

            <dl className="mt-4 space-y-2.5 text-[12.5px]">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500">Class</dt>
                <dd className="font-medium text-rail-950">Single class</dd>
              </div>

              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500">Coach</dt>
                <dd className="text-right font-medium text-rail-950">
                  {selectedCoaches || activeCoach.label}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500">Journey date</dt>
                <dd className="font-medium text-rail-950">
                  {formatSummaryDate(travelDate)}
                </dd>
              </div>

              <div className="flex items-start justify-between gap-3">
                <dt className="text-slate-500">Seats</dt>
                <dd className="flex max-w-[180px] flex-wrap justify-end gap-1">
                  {sortedSeats.length > 0 ? (
                    sortedSeats.map((seat) => (
                      <span
                        key={seat}
                        className="rounded-md border border-rail-200 bg-rail-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-rail-800 tabular-nums"
                      >
                        {seatCoachTag(seat)}
                      </span>
                    ))
                  ) : (
                    <span className="text-slate-400">None</span>
                  )}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500">Fare × seats</dt>
                <dd className="font-medium text-rail-950">
                  Calculated at checkout
                </dd>
              </div>
            </dl>

            <div className="my-4 border-t border-rail-100" />

            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[13px] font-medium text-slate-600">
                Total
              </span>
              <span className="text-[13px] font-semibold text-rail-950">
                Computed server-side
              </span>
            </div>

            <div className="mt-4 space-y-2">
              {activeStep === "seats" ? (
                <Button
                  type="button"
                  onClick={handleContinueToPassengers}
                  className="h-11 w-full gap-1.5 rounded-xl bg-rail-950 text-[13.5px] font-semibold text-white hover:bg-rail-800"
                >
                  Continue to passengers
                  <ArrowRight className="size-4" strokeWidth={2} />
                </Button>
              ) : (
                <Button
                  type="submit"
                  className="h-11 w-full rounded-xl bg-rail-950 text-[13.5px] font-semibold text-white hover:bg-rail-800"
                >
                  Review booking details
                </Button>
              )}

              <div className="flex items-center justify-between gap-2 pt-1">
                {sortedSeats.length > 0 ? (
                  <button
                    type="button"
                    onClick={handleClearSeats}
                    className="text-[11.5px] font-medium text-slate-500 hover:text-rail-950"
                  >
                    Clear seats
                  </button>
                ) : (
                  <span />
                )}
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1 text-[11.5px] font-medium text-slate-500 hover:text-rail-950"
                >
                  <RotateCcw className="size-3" />
                  Reset
                </button>
              </div>
            </div>

            <p className="mt-3 text-[11.5px] leading-relaxed text-slate-500">
              Seats follow passengers: pick seats on the carriage map and
              we&apos;ll prepare a passenger entry for each.
            </p>
          </section>

          {draft ? (
            <section
              role="status"
              aria-live="polite"
              className="rounded-2xl border border-emerald-200 bg-emerald-50/85 p-5 text-emerald-950"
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
                        {formatSummaryDate(draft.travelDate)}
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
                    {draft.passengers.map((passenger, index) => (
                      <li
                        key={passenger.seatNumber}
                        className="flex items-center justify-between gap-2"
                      >
                        <span className="font-mono font-semibold tabular-nums">
                          {seatCoachTag(passenger.seatNumber)} (P{index + 1})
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
    </div>
  )
}
