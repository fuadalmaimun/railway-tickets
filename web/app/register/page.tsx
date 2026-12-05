import type { Metadata } from "next"

import { AuthShell } from "@/components/auth/auth-shell"
import { RegisterForm } from "@/components/auth/register-form"
import { getSafeRedirectPath } from "@/lib/redirect"

export const metadata: Metadata = {
  title: "Create your account | RailWay",
  description:
    "Create a RailWay passenger account to search trains, book seats, and get your ticket by email.",
}

type RegisterPageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

export default async function RegisterPage({
  searchParams,
}: RegisterPageProps) {
  const params = await searchParams
  const redirectTo = getSafeRedirectPath(params.redirectTo)

  return (
    <AuthShell
      eyebrow="Your journey starts here"
      title="One account. Every journey."
      description="Create a passenger account to search departures, choose your seat, and keep your bookings together."
    >
      <RegisterForm redirectTo={redirectTo} />
    </AuthShell>
  )
}
