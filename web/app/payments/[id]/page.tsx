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

export default async function PaymentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ payment?: string | string[] }>
}) {
  const { id } = await params
  const { payment } = await searchParams
  const paymentStatus = Array.isArray(payment) ? payment[0] : payment
  const session = await auth.api.getSession({ headers: await headers() })

  if (!session) {
    redirect(buildAuthHref("/login", `/payments/${encodeURIComponent(id)}`))
  }

  return (
    <div className="min-h-svh bg-paper">
      <Navbar />
      <main className="mx-auto w-full max-w-[900px] px-4 py-6 sm:px-6 lg:px-8">
        <PaymentReview id={id} paymentStatus={paymentStatus ?? null} />
      </main>
    </div>
  )
}
