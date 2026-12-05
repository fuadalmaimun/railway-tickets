import type { Metadata } from "next"
import Link from "next/link"
import { headers } from "next/headers"
import {
  AlertCircle,
  Eye,
  Pencil,
  Plus,
  TrainFront,
  Trash2,
} from "lucide-react"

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

const dateFormatter = new Intl.DateTimeFormat("en", { dateStyle: "medium" })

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
              ? "Trains you created. You can add a train now; details, editing, and deletion come next."
              : "Every train on the platform. You can add a train now; details, editing, and deletion come next."}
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

      <Card className="gap-0 overflow-hidden py-0">
        <CardHeader className="border-b border-slate-100 px-5 py-4">
          <CardTitle>All trains</CardTitle>
          <CardDescription>
            {result.ok
              ? `${result.trains.length} ${
                  result.trains.length === 1 ? "train" : "trains"
                } in scope. View, edit, and delete actions are coming next.`
              : "Train list unavailable until the API responds."}
          </CardDescription>
        </CardHeader>

        {result.ok && result.trains.length > 0 ? (
          <ul className="divide-y divide-slate-100">
            {result.trains.map((train) => {
              const assignment =
                train.operatorId === null
                  ? "Unassigned"
                  : train.operatorId === session.user.id
                    ? "Assigned to you"
                    : "Assigned to another operator"

              return (
                <li
                  key={train._id}
                  className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-rail-50 px-2 py-1 text-[11px] font-bold tracking-[0.04em] text-rail-800 ring-1 ring-rail-100">
                        {train.code}
                      </span>
                      <p className="truncate text-[14px] font-semibold tracking-[-0.01em] text-rail-950">
                        {train.name}
                      </p>
                    </div>
                    <p className="mt-1 text-[11.5px] text-slate-500">
                      {assignment}
                      <span aria-hidden="true" className="mx-1.5">
                        ·
                      </span>
                      Created {dateFormatter.format(new Date(train.createdAt))}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      disabled
                      title="View details is not implemented yet"
                      className={cn(
                        buttonVariants({ variant: "ghost", size: "sm" }),
                        "text-slate-500"
                      )}
                    >
                      <Eye className="size-3.5" strokeWidth={2} />
                      View
                    </button>
                    <button
                      type="button"
                      disabled
                      title="Editing is not implemented yet"
                      className={cn(
                        buttonVariants({ variant: "ghost", size: "sm" }),
                        "text-slate-500"
                      )}
                    >
                      <Pencil className="size-3.5" strokeWidth={2} />
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled
                      title="Deletion is not implemented yet"
                      className={cn(
                        buttonVariants({ variant: "destructive", size: "sm" }),
                        "text-red-700"
                      )}
                    >
                      <Trash2 className="size-3.5" strokeWidth={2} />
                      Delete
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        ) : result.ok ? (
          <div className="flex flex-col items-center gap-2 px-5 py-12 text-center">
            <span className="grid size-11 place-items-center rounded-2xl bg-rail-50 text-rail-700 ring-1 ring-rail-100">
              <TrainFront className="size-5" strokeWidth={1.9} />
            </span>
            <p className="text-[14px] font-semibold text-rail-950">
              No trains yet
            </p>
            <p className="max-w-sm text-[12.5px] leading-relaxed text-slate-500">
              Add the first train, then come back here to view, edit, or delete
              it once those actions are built.
            </p>
            <Link
              href="/dashboard/trains/new"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "mt-1 rounded-full"
              )}
            >
              <Plus className="size-3.5" strokeWidth={2} />
              Add a train
            </Link>
          </div>
        ) : null}
      </Card>
    </div>
  )
}
