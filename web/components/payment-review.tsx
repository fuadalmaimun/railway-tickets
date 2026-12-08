"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  CreditCard,
  LoaderCircle,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { getBookingById, initiatePayment, type SavedBooking } from "@/lib/api"

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; booking: SavedBooking }

function formatMoney(minor: number | null, currency: string | null) {
  if (minor === null) {
    return "Not available"
  }
  return `${(minor / 100).toFixed(2)} ${currency ?? ""}`.trim()
}

function statusMessage(status: string | null) {
  switch (status) {
    case "confirmed":
      return "Payment verified. Your booking is confirmed."
    case "manual_review":
      return "Payment was verified after the hold ended. Your booking needs review; no other seat was assigned."
    case "success":
      return "Returning from the payment gateway. We are verifying the payment on the server."
    case "failed":
    case "cancelled":
      return "Payment was not completed. Your seats were not booked."
    case "unverified":
      return "We could not verify this payment. No booking was confirmed."
    default:
      return null
  }
}

export function PaymentReview({
  id,
  paymentStatus,
  origin,
  destination,
  seatClass,
}: {
  id: string
  paymentStatus: string | null
  origin: string | null
  destination: string | null
  seatClass: string | null
}) {
  const [state, setState] = useState<LoadState>({ status: "loading" })
  const [paying, setPaying] = useState(false)
  const [payError, setPayError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    getBookingById(id).then((result) => {
      if (cancelled) {
        return
      }
      if (result.ok) {
        setState({ status: "ready", booking: result.booking })
      } else {
        setState({ status: "error", message: result.message })
      }
    })

    return () => {
      cancelled = true
    }
  }, [id])

  async function handlePay() {
    if (state.status !== "ready") {
      return
    }

    setPaying(true)
    setPayError(null)

    const result = await initiatePayment(id, {
      trainId: state.booking.departureId,
      origin: origin ?? "",
      destination: destination ?? "",
      seatIds: state.booking.seats.map((seat) => seat.seatNumber),
      selectedClass: seatClass ?? "Single class",
    })
    setPaying(false)

    if (!result.ok) {
      setPayError(result.message)
      return
    }

    window.location.assign(result.redirectUrl)
  }

  const notice = statusMessage(paymentStatus)

  return (
    <div className="space-y-5">
      <div>
        <Link
          href="/trains"
          className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-rail-700 hover:text-rail-950"
        >
          <ArrowLeft className="size-3.5" />
          Back to trains
        </Link>
        <h1 className="mt-2.5 text-[28px] leading-tight font-semibold tracking-[-0.03em] text-rail-950">
          Complete your payment
        </h1>
        <p className="mt-1 text-[13px] text-slate-500">
          Review the saved booking, then continue to the payment gateway.
        </p>
      </div>

      {notice ? (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[12.5px] text-amber-900"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />
          <span>{notice}</span>
        </div>
      ) : null}

      {state.status === "loading" ? (
        <div className="flex items-center gap-2 rounded-2xl border border-rail-100 bg-white p-6 text-[13px] text-slate-500">
          <LoaderCircle className="size-4 animate-spin" />
          Loading booking...
        </div>
      ) : null}

      {state.status === "error" ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-[13px] text-red-800">
          {state.message}
        </div>
      ) : null}

      {state.status === "ready" ? (
        <section className="rounded-2xl border border-rail-100 bg-white p-5 shadow-[0_12px_32px_-28px_rgba(7,27,47,0.35)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[15px] font-semibold text-rail-950">
              Booking review
            </h2>
            <span className="rounded-full bg-rail-100 px-2.5 py-1 text-[11px] font-semibold text-rail-800">
              {state.booking.status}
            </span>
          </div>

          <div className="mt-4 rounded-lg border border-rail-100 bg-paper px-3 py-2">
            <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
              Booking ID
            </p>
            <p className="mt-0.5 font-mono text-[13px] font-semibold break-all text-rail-950">
              {state.booking.id}
            </p>
          </div>

          <dl className="mt-4 space-y-2.5 text-[12.5px]">
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500">Fare per seat</dt>
              <dd className="font-medium text-rail-950">
                {formatMoney(
                  state.booking.fareSnapshot?.amountMinorPerSeat ?? null,
                  state.booking.currency
                )}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="flex items-center gap-1.5 text-slate-500">
                <Clock className="size-3.5" /> Hold expires
              </dt>
              <dd className="font-mono font-medium text-rail-950">
                {state.booking.expiresAt}
              </dd>
            </div>
          </dl>

          <ul className="mt-4 space-y-2 border-t border-rail-100 pt-4 text-[12.5px]">
            {state.booking.seats.map((seat) => (
              <li
                key={seat.seatNumber}
                className="flex items-center justify-between gap-3"
              >
                <span className="font-mono font-semibold text-rail-950 tabular-nums">
                  Seat {seat.seatNumber}
                </span>
                <span className="truncate text-rail-800">
                  {seat.passengerName}
                </span>
                <span className="font-medium text-rail-950">
                  {formatMoney(seat.priceMinor, state.booking.currency)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex items-baseline justify-between border-t border-rail-100 pt-4">
            <span className="text-[13px] font-medium text-slate-600">
              Total to pay
            </span>
            <span className="text-[17px] font-semibold text-rail-950">
              {formatMoney(state.booking.totalMinor, state.booking.currency)}
            </span>
          </div>

          <div className="mt-5 space-y-2">
            <Button
              type="button"
              onClick={handlePay}
              disabled={paying || state.booking.status !== "PENDING_PAYMENT"}
              className="h-11 w-full gap-2 rounded-xl bg-rail-950 text-[13.5px] font-semibold text-white hover:bg-rail-800 disabled:opacity-60"
            >
              {paying ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <CreditCard className="size-4" />
              )}
              {paying ? "Starting payment..." : "Pay now"}
            </Button>

            {state.booking.status !== "PENDING_PAYMENT" ? (
              <p className="text-center text-[11.5px] text-slate-500">
                This booking is no longer pending payment.
              </p>
            ) : null}

            {payError ? (
              <p role="alert" className="text-[12px] font-medium text-red-600">
                {payError}
              </p>
            ) : null}
          </div>

          <p className="mt-3 flex items-center gap-1.5 text-[11.5px] text-slate-500">
            <CheckCircle2 className="size-3.5 shrink-0 text-rail-500" />
            Payment is processed by SSLCommerz sandbox. The server verifies it
            before confirming the booking.
          </p>
        </section>
      ) : null}
    </div>
  )
}
