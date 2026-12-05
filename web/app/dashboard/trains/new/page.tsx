import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"

import { TrainForm } from "@/components/dashboard/train-form"
import { requireDashboardHref } from "@/lib/dashboard-session"

export const metadata: Metadata = {
  title: "New train | RailWay dashboard",
  description: "Register a train and link it to an operator.",
}

export default async function NewTrainPage() {
  const session = await requireDashboardHref("/dashboard/trains")
  const isOperator = session.user.role === "operator"

  return (
    <div className="space-y-5">
      <div>
        <Link
          href="/dashboard/trains"
          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-slate-500 transition-colors hover:text-rail-950 focus-visible:ring-2 focus-visible:ring-rail-500/40 focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          <ArrowLeft className="size-3.5" strokeWidth={2} />
          Back to trains
        </Link>

        <h1 className="mt-3 text-[24px] font-semibold tracking-[-0.04em] text-rail-950">
          Add a train
        </h1>
        <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-slate-500">
          {isOperator
            ? "Enter the details of a train you operate. It will be saved under your account."
            : "Register a train. The operator can be assigned after it is created."}
        </p>
      </div>

      <TrainForm operatorName={isOperator ? session.user.name : null} />
    </div>
  )
}
