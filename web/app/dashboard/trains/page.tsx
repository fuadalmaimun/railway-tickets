import type { Metadata } from "next"
import Link from "next/link"
import { headers } from "next/headers"
import { AlertCircle, Plus } from "lucide-react"

import { TrainsManager } from "@/components/dashboard/trains-manager"
import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { fetchTrains } from "@/lib/api"
import { requireDashboardHref } from "@/lib/dashboard-session"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "Trains | RailWay dashboard",
  description: "Browse the trains you can manage.",
}

export default async function TrainsPage() {
  const session = await requireDashboardHref("/dashboard/trains")
  const role = session.user.role ?? "passenger"
  const cookie = (await headers()).get("cookie") ?? ""
  const result = await fetchTrains(cookie)

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-bold tracking-[0.16em] text-slate-400 uppercase">
            Trains
          </p>
          <h1 className="mt-1 text-[24px] font-semibold tracking-[-0.04em] text-rail-950">
            {role === "operator" ? "Your trains" : "All trains"}
          </h1>
          <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-slate-500">
            {role === "operator"
              ? "Trains you created. Add, view, edit, or remove them below."
              : "Every train on the platform. Add, view, edit, or remove them below."}
          </p>
        </div>

        <Link
          href="/dashboard/trains/new"
          className={cn(
            buttonVariants({ size: "lg" }),
            "h-10 shrink-0 rounded-full px-4"
          )}
        >
          <Plus className="size-4" strokeWidth={2.2} />
          New train
        </Link>
      </div>

      {!result.ok ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3.5 text-red-800"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" strokeWidth={2} />
          <div>
            <p className="text-[13px] font-semibold">Could not load trains</p>
            <p className="mt-0.5 text-[12.5px] leading-relaxed">
              {result.message}
            </p>
          </div>
        </div>
      ) : null}

      {result.ok ? (
        <TrainsManager
          trains={result.trains}
          currentUserId={session.user.id}
        />
      ) : (
        <Card className="gap-0 overflow-hidden py-0">
          <CardHeader className="border-b border-white/10 px-5 py-4">
            <CardTitle>All trains</CardTitle>
            <CardDescription>
              Train list unavailable until the API responds.
            </CardDescription>
          </CardHeader>
        </Card>
      )}
    </div>
  )
}
