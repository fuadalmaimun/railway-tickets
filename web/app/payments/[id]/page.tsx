import type { Metadata } from "next"
import { headers } from "next/headers"
import { redirect } from "next/navigation"

import { Navbar } from "@/components/navbar"
import { PaymentReview } from "@/components/payment-review"
import { auth } from "@/lib/auth"
import { buildAuthHref } from "@/lib/redirect"

export const metadata: Metadata = {
  title: "Payment | RailWay",
  description: "Review your booking and complete payment.",
}

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

export default async function PaymentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{
    payment?: string | string[]
    origin?: string | string[]
    destination?: string | string[]
    seatClass?: string | string[]
  }>
}) {
  const { id } = await params
  const query = await searchParams
  const paymentStatus = firstValue(query.payment)
  const origin = firstValue(query.origin)
  const destination = firstValue(query.destination)
  const seatClass = firstValue(query.seatClass)
  const session = await auth.api.getSession({ headers: await headers() })

  if (!session) {
    redirect(buildAuthHref("/login", `/payments/${encodeURIComponent(id)}`))
  }

  return (
    <div className="min-h-svh bg-paper">
      <Navbar />
      <main className="mx-auto w-full max-w-[900px] px-4 py-6 sm:px-6 lg:px-8">
        <PaymentReview
          id={id}
          paymentStatus={paymentStatus ?? null}
          origin={origin ?? null}
          destination={destination ?? null}
          seatClass={seatClass ?? null}
        />
      </main>
    </div>
  )
}
