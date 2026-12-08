import type { Metadata } from "next"
import Link from "next/link"
import { CheckCircle2 } from "lucide-react"

import { Navbar } from "@/components/navbar"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "Payment successful | RailWay",
  description: "Your payment was verified.",
}

type SuccessPageProps = {
  searchParams: Promise<{
    booking?: string | string[]
    outcome?: string | string[]
  }>
}

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

export default async function PaymentSuccessPage({
  searchParams,
}: SuccessPageProps) {
  const params = await searchParams
  const booking = firstValue(params.booking)
  const outcome = firstValue(params.outcome)
  const needsReview = outcome === "manual_review"

  return (
    <div className="min-h-svh bg-paper">
      <Navbar />
      <main className="mx-auto w-full max-w-[640px] px-4 py-10 sm:px-6">
        <section className="rounded-2xl border border-rail-100 bg-white p-7 text-center shadow-[0_18px_45px_-38px_rgba(7,27,47,0.45)]">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
            <CheckCircle2 className="size-7" strokeWidth={1.8} />
          </span>

          <p className="mt-4 text-[10px] font-bold tracking-[0.16em] text-emerald-700 uppercase">
            {needsReview ? "Payment verified" : "Payment successful"}
          </p>
          <h1 className="mt-2 text-[26px] leading-tight font-semibold tracking-[-0.03em] text-rail-950">
            {needsReview
              ? "Your payment needs review"
              : "Your ticket is confirmed"}
          </h1>
          <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-slate-500">
            {needsReview
              ? "The payment was verified after the seat hold ended. No other seat was assigned; we will review your booking."
              : "The payment was verified by the server. You can view your booking below."}
          </p>

          {booking ? (
            <div className="mt-5 rounded-lg border border-rail-100 bg-paper px-3 py-2">
              <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                Booking ID
              </p>
              <p className="mt-0.5 font-mono text-[13px] font-semibold break-all text-rail-950">
                {booking}
              </p>
            </div>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            {booking ? (
              <Link
                href={`/payments/${encodeURIComponent(booking)}`}
                className={cn(
                  buttonVariants(),
                  "h-10 rounded-xl bg-rail-950 px-5 text-[13px] font-semibold text-white hover:bg-rail-800"
                )}
              >
                View booking
              </Link>
            ) : null}
            <Link
              href="/trains"
              className={cn(
                buttonVariants(),
                "h-10 rounded-xl border-rail-200 bg-white px-5 text-[13px] font-semibold text-rail-900 hover:bg-rail-50"
              )}
            >
              Back to trains
            </Link>
          </div>
        </section>
      </main>
    </div>
  )
}
