import type { Metadata } from "next"

import { AuthShell } from "@/components/auth/auth-shell"
import { RegisterForm } from "@/components/auth/register-form"

export const metadata: Metadata = {
  title: "Create your account | RailWay",
  description:
    "Create a RailWay passenger account to search trains, book seats, and get your ticket by email.",
}

export default function RegisterPage() {
  return (
    <AuthShell
      eyebrow="Your journey starts here"
      title="One account. Every journey."
      description="Create a passenger account to search departures, choose your seat, and keep your bookings together."
    >
      <RegisterForm />
    </AuthShell>
  )
}
