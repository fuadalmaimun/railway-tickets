import type { Metadata } from "next"

import { AuthShell } from "@/components/auth/auth-shell"
import { LoginForm } from "@/components/auth/login-form"
import { getSafeRedirectPath } from "@/lib/redirect"

export const metadata: Metadata = {
  title: "Log in | RailWay",
  description:
    "Sign in to your RailWay passenger account to manage bookings and continue your journey.",
}

type LoginPageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams
  const redirectTo = getSafeRedirectPath(params.redirectTo)

  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Your next journey is waiting."
      description="Sign in to pick up where you left off, manage your bookings, and keep moving."
    >
      <LoginForm redirectTo={redirectTo} />
    </AuthShell>
  )
}
