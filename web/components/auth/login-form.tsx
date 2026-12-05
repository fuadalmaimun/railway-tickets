"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { motion, useReducedMotion } from "motion/react"
import {
  ArrowRight,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Mail,
} from "lucide-react"

import { authClient } from "@/lib/auth-client"
import { buildAuthHref, getSafeRedirectPath } from "@/lib/redirect"
import { cn } from "@/lib/utils"

import { Field, inputClassName } from "./form-field"

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

type FormValues = {
  email: string
  password: string
}

type FieldErrors = Partial<Record<keyof FormValues, string>>

const initialValues: FormValues = {
  email: "",
  password: "",
}

function validate(values: FormValues): FieldErrors {
  const errors: FieldErrors = {}

  if (!values.email.trim()) {
    errors.email = "Enter your email address."
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = "Enter a valid email address."
  }

  if (!values.password) {
    errors.password = "Enter your password."
  }

  return errors
}

function getSignInError(error: {
  code?: string
  message?: string
  status?: number
}) {
  if (error.status === 401 || error.code === "INVALID_EMAIL_OR_PASSWORD") {
    return "Invalid email or password."
  }

  if (error.code === "EMAIL_NOT_VERIFIED") {
    return "Verify your email before signing in."
  }

  return error.message || "We could not sign you in. Please try again."
}

export function LoginForm({ redirectTo = "/" }: { redirectTo?: string }) {
  const router = useRouter()
  const safeRedirect = getSafeRedirectPath(redirectTo)
  const registerHref = buildAuthHref("/register", safeRedirect)
  const hasBookingRedirect = safeRedirect.startsWith("/trains/")
  const [values, setValues] = useState<FormValues>(initialValues)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const reduceMotion = useReducedMotion()

  function updateField(field: keyof FormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
    setFormError(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const nextErrors = validate(values)
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    setSubmitting(true)
    setFormError(null)

    const { error } = await authClient.signIn.email({
      email: values.email.trim().toLowerCase(),
      password: values.password,
      rememberMe: true,
    })

    if (error) {
      setSubmitting(false)
      setFormError(getSignInError(error))
      return
    }

    router.push(safeRedirect)
    router.refresh()
  }

  const motionProps = reduceMotion
    ? { initial: false as const, animate: { opacity: 1, y: 0 } }
    : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 } }

  return (
    <motion.div
      {...motionProps}
      transition={{ duration: 0.4, ease: EASE }}
      className="rounded-[28px] border border-white/80 bg-white p-6 shadow-[0_30px_80px_-40px_rgba(7,27,47,0.35)] ring-1 ring-rail-950/[0.04] sm:p-8"
    >
      <nav
        aria-label="Authentication mode"
        className="mb-6 grid grid-cols-2 gap-1 rounded-full border border-slate-200/80 bg-paper p-1"
      >
        <span
          aria-current="page"
          className="inline-flex h-9 items-center justify-center rounded-full bg-rail-950 text-[13px] font-semibold text-white shadow-xs"
        >
          Sign in
        </span>
        <Link
          href={registerHref}
          className="inline-flex h-9 items-center justify-center rounded-full text-[13px] font-semibold text-slate-600 transition-colors hover:text-rail-950"
        >
          Sign up
        </Link>
      </nav>

      <p className="text-[11px] font-semibold tracking-[0.18em] text-rail-500 uppercase">
        Passenger account
      </p>
      <h2 className="mt-2 text-[30px] leading-[1.05] font-semibold tracking-[-0.05em] text-rail-950">
        Welcome back
      </h2>
      <p className="mt-2.5 text-[14px] leading-relaxed text-slate-500">
        {hasBookingRedirect
          ? "Sign in or create an account to continue to your train booking."
          : "Sign in to manage your bookings and continue your journey."}
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <Field
          id="email"
          label="Email address"
          error={errors.email}
          icon={<Mail className="size-4" strokeWidth={1.9} />}
        >
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            value={values.email}
            onChange={(event) => updateField("email", event.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "email-error" : undefined}
            placeholder="you@example.com"
            className={inputClassName}
          />
        </Field>

        <Field
          id="password"
          label="Password"
          error={errors.password}
          icon={<LockKeyhole className="size-4" strokeWidth={1.9} />}
        >
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            value={values.password}
            onChange={(event) => updateField("password", event.target.value)}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "password-error" : undefined}
            placeholder="Enter your password"
            className={cn(inputClassName, "pr-11")}
          />
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute top-1/2 right-2.5 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-rail-900 focus-visible:ring-2 focus-visible:ring-rail-500/40 focus-visible:outline-none"
          >
            {showPassword ? (
              <EyeOff className="size-4" strokeWidth={1.9} />
            ) : (
              <Eye className="size-4" strokeWidth={1.9} />
            )}
          </button>
        </Field>

        {formError ? (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-[12.5px] font-medium text-red-700"
          >
            {formError}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={submitting}
          className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-rail-950 text-[14px] font-semibold text-white shadow-[0_10px_24px_-12px_rgba(7,27,47,0.8)] transition-colors hover:bg-rail-800 disabled:cursor-not-allowed disabled:opacity-70 focus-visible:ring-2 focus-visible:ring-rail-500/50 focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          {submitting ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : null}
          {submitting ? "Signing in..." : "Sign in"}
          {!submitting ? (
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          ) : null}
        </button>
      </form>

      <div className="mt-5 border-t border-slate-100 pt-5 text-center text-[13px] text-slate-500">
        New to RailWay?{" "}
        <Link
          href={registerHref}
          className="font-semibold text-rail-950 underline-offset-4 transition-colors hover:text-rail-600 hover:underline"
        >
          Create a passenger account
        </Link>
      </div>
    </motion.div>
  )
}
