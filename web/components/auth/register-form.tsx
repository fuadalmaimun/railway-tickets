"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Mail,
  UserRound,
} from "lucide-react"

import { authClient } from "@/lib/auth-client"
import { buildAuthHref, getSafeRedirectPath } from "@/lib/redirect"
import { cn } from "@/lib/utils"

import { Field, inputClassName } from "./form-field"

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

type FormValues = {
  fullName: string
  email: string
  password: string
  confirmPassword: string
}

type FieldErrors = Partial<Record<keyof FormValues, string>>

const initialValues: FormValues = {
  fullName: "",
  email: "",
  password: "",
  confirmPassword: "",
}

function validate(values: FormValues): FieldErrors {
  const errors: FieldErrors = {}

  if (!values.fullName.trim()) {
    errors.fullName = "Enter your full name."
  }

  if (!values.email.trim()) {
    errors.email = "Enter your email address."
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = "Enter a valid email address."
  }

  if (!values.password) {
    errors.password = "Enter a password."
  } else if (values.password.length < 8) {
    errors.password = "Use at least 8 characters."
  } else if (values.password.length > 128) {
    errors.password = "Use 128 characters or fewer."
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = "Confirm your password."
  } else if (values.password !== values.confirmPassword) {
    errors.confirmPassword = "Passwords do not match."
  }

  return errors
}

function getSignUpError(error: {
  code?: string
  message?: string
  status?: number
}) {
  switch (error.code) {
    case "USER_ALREADY_EXISTS":
      return "This email is already registered. Try logging in instead."
    case "INVALID_EMAIL":
      return "Enter a valid email address."
    case "PASSWORD_TOO_SHORT":
      return "Use a password with at least 8 characters."
    case "PASSWORD_TOO_LONG":
      return "Use a password with 128 characters or fewer."
    default:
      return (
        error.message ||
        "We could not create your account. Please try again."
      )
  }
}

export function RegisterForm({ redirectTo = "/" }: { redirectTo?: string }) {
  const router = useRouter()
  const safeRedirect = getSafeRedirectPath(redirectTo)
  const loginHref = buildAuthHref("/login", safeRedirect)
  const hasCustomRedirect = safeRedirect !== "/"
  const [values, setValues] = useState<FormValues>(initialValues)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [resendState, setResendState] = useState<
    "idle" | "sending" | "sent" | "error"
  >("idle")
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

    const email = values.email.trim().toLowerCase()
    const { error } = await authClient.signUp.email({
      name: values.fullName.trim(),
      email,
      password: values.password,
      callbackURL: safeRedirect,
    })

    if (error) {
      setSubmitting(false)
      setFormError(getSignUpError(error))
      return
    }

    if (hasCustomRedirect) {
      router.push(safeRedirect)
      router.refresh()
      return
    }

    setSubmitting(false)
    setSubmittedEmail(email)
  }

  async function handleResend() {
    if (!submittedEmail) {
      return
    }

    setResendState("sending")
    const { error } = await authClient.sendVerificationEmail({
      email: submittedEmail,
      callbackURL: "/",
    })
    setResendState(error ? "error" : "sent")
  }

  const motionProps = reduceMotion
    ? { initial: false as const, animate: { opacity: 1, y: 0 } }
    : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 } }

  return (
    <AnimatePresence mode="wait" initial={false}>
      {submittedEmail ? (
        <motion.div
          key="success"
          {...motionProps}
          transition={{ duration: 0.4, ease: EASE }}
          className="rounded-[28px] border border-white/80 bg-white p-6 shadow-[0_30px_80px_-40px_rgba(7,27,47,0.35)] ring-1 ring-rail-950/[0.04] sm:p-8"
        >
          <div className="grid size-12 place-items-center rounded-2xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="size-6" strokeWidth={1.9} />
          </div>

          <h2 className="mt-5 text-[28px] leading-[1.1] font-semibold tracking-[-0.045em] text-rail-950">
            Check your email
          </h2>
          <p className="mt-3 text-[14.5px] leading-relaxed text-slate-600">
            We sent a verification link to{" "}
            <span className="font-semibold text-rail-950">
              {submittedEmail}
            </span>
            . You&apos;re signed in as a passenger — open the link to verify
            your email before booking.
          </p>

          {process.env.NODE_ENV === "development" ? (
            <div className="mt-5 rounded-2xl border border-slate-200/80 bg-paper px-4 py-3.5">
              <p className="text-[12.5px] font-semibold text-rail-950">
                Local development
              </p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600">
                No email provider is connected yet. The verification link is
                printed in the terminal running{" "}
                <code className="rounded bg-white px-1.5 py-0.5 text-[11.5px] text-rail-900 ring-1 ring-slate-200">
                  npm run dev
                </code>
                .
              </p>
            </div>
          ) : null}

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={handleResend}
              disabled={resendState === "sending" || resendState === "sent"}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-slate-200 bg-white text-[13.5px] font-semibold text-rail-950 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:ring-2 focus-visible:ring-rail-500/40 focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              {resendState === "sending" ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : null}
              {resendState === "sent"
                ? "Verification email sent"
                : resendState === "sending"
                  ? "Sending..."
                  : "Resend verification email"}
            </button>

            <Link
              href="/"
              className="inline-flex h-11 items-center justify-center rounded-full bg-rail-950 text-[13.5px] font-semibold text-white transition-colors hover:bg-rail-800 focus-visible:ring-2 focus-visible:ring-rail-500/50 focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              Back to home
            </Link>
          </div>

          {resendState === "error" ? (
            <p role="status" className="mt-3 text-[12.5px] text-red-600">
              We could not resend the email. Please try again.
            </p>
          ) : null}
        </motion.div>
      ) : (
        <motion.div
          key="form"
          {...motionProps}
          transition={{ duration: 0.4, ease: EASE }}
          className="rounded-[28px] border border-white/80 bg-white p-6 shadow-[0_30px_80px_-40px_rgba(7,27,47,0.35)] ring-1 ring-rail-950/[0.04] sm:p-8"
        >
          <nav
            aria-label="Authentication mode"
            className="mb-6 grid grid-cols-2 gap-1 rounded-full border border-slate-200/80 bg-paper p-1"
          >
            <Link
              href={loginHref}
              className="inline-flex h-9 items-center justify-center rounded-full text-[13px] font-semibold text-slate-600 transition-colors hover:text-rail-950"
            >
              Sign in
            </Link>
            <span
              aria-current="page"
              className="inline-flex h-9 items-center justify-center rounded-full bg-rail-950 text-[13px] font-semibold text-white shadow-xs"
            >
              Sign up
            </span>
          </nav>

          <p className="text-[11px] font-semibold tracking-[0.18em] text-rail-500 uppercase">
            Passenger account
          </p>
          <h2 className="mt-2 text-[30px] leading-[1.05] font-semibold tracking-[-0.05em] text-rail-950">
            Create your account
          </h2>
          <p className="mt-2.5 text-[14px] leading-relaxed text-slate-500">
            {safeRedirect.startsWith("/trains/")
              ? "Create your passenger account to continue to your train booking."
              : "Save your details and keep every journey in one place."}
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <Field
              id="fullName"
              label="Full name"
              error={errors.fullName}
              icon={<UserRound className="size-4" strokeWidth={1.9} />}
            >
              <input
                id="fullName"
                name="fullName"
                type="text"
                autoComplete="name"
                value={values.fullName}
                onChange={(event) =>
                  updateField("fullName", event.target.value)
                }
                aria-invalid={Boolean(errors.fullName)}
                aria-describedby={
                  errors.fullName ? "fullName-error" : undefined
                }
                placeholder="Your full name"
                className={inputClassName}
              />
            </Field>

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
              action={
                <span className="text-[11px] font-medium text-slate-400">
                  8+ characters
                </span>
              }
            >
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={values.password}
                onChange={(event) =>
                  updateField("password", event.target.value)
                }
                aria-invalid={Boolean(errors.password)}
                aria-describedby={
                  errors.password ? "password-error" : undefined
                }
                placeholder="Create a password"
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

            <Field
              id="confirmPassword"
              label="Confirm password"
              error={errors.confirmPassword}
              icon={<LockKeyhole className="size-4" strokeWidth={1.9} />}
            >
              <input
                id="confirmPassword"
                name="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                autoComplete="new-password"
                value={values.confirmPassword}
                onChange={(event) =>
                  updateField("confirmPassword", event.target.value)
                }
                aria-invalid={Boolean(errors.confirmPassword)}
                aria-describedby={
                  errors.confirmPassword
                    ? "confirmPassword-error"
                    : undefined
                }
                placeholder="Repeat your password"
                className={cn(inputClassName, "pr-11")}
              />
              <button
                type="button"
                onClick={() =>
                  setShowConfirmPassword((visible) => !visible)
                }
                aria-label={
                  showConfirmPassword ? "Hide password" : "Show password"
                }
                className="absolute top-1/2 right-2.5 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-rail-900 focus-visible:ring-2 focus-visible:ring-rail-500/40 focus-visible:outline-none"
              >
                {showConfirmPassword ? (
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
              {submitting ? "Creating account..." : "Create passenger account"}
              {!submitting ? (
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              ) : null}
            </button>
          </form>

          <p className="mt-4 text-center text-[12px] leading-relaxed text-slate-400">
            New accounts start as passengers. Operator and admin access is
            assigned by an administrator.
          </p>

          <div className="mt-5 border-t border-slate-100 pt-5 text-center text-[13px] text-slate-500">
            Already have an account?{" "}
            <Link
              href={loginHref}
              className="font-semibold text-rail-950 underline-offset-4 transition-colors hover:text-rail-600 hover:underline"
            >
              Log in
            </Link>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
