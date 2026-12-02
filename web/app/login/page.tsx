import type { Metadata } from "next"

import { AuthShell } from "@/components/auth/auth-shell"
import { LoginForm } from "@/components/auth/login-form"

export const metadata: Metadata = {
  title: "Log in | RailWay",
  description:
    "Sign in to your RailWay passenger account to manage bookings and continue your journey.",
}

export default function LoginPage() {
  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Your next journey is waiting."
      description="Sign in to pick up where you left off, manage your bookings, and keep moving."
    >
      <LoginForm />
    </AuthShell>
  )
}
