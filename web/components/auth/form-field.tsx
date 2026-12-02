import type { ReactNode } from "react"

export const inputClassName =
  "h-12 w-full rounded-xl border border-slate-200 bg-white pr-3.5 pl-11 text-[14px] text-rail-950 shadow-[0_1px_2px_rgba(7,27,47,0.03)] outline-none transition placeholder:text-slate-400 focus:border-rail-500 focus:ring-4 focus:ring-rail-500/10 aria-invalid:border-red-400 aria-invalid:ring-red-500/10"

export function Field({
  id,
  label,
  error,
  icon,
  action,
  children,
}: {
  id: string
  label: string
  error?: string
  icon: ReactNode
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label
          htmlFor={id}
          className="text-[13px] font-semibold tracking-[-0.01em] text-rail-950"
        >
          {label}
        </label>
        {action}
      </div>

      <div className="relative mt-2">
        <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400">
          {icon}
        </span>
        {children}
      </div>

      {error ? (
        <p
          id={`${id}-error`}
          className="mt-1.5 text-[12px] font-medium text-red-600"
        >
          {error}
        </p>
      ) : null}
    </div>
  )
}
