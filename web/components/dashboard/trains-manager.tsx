"use client"

import { useState, type FormEvent } from "react"
import { Eye, Pencil, Plus, TrainFront, Trash2 } from "lucide-react"
import Link from "next/link"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { Train } from "@/lib/api"
import { formatTrainRoute, resolveTrainRoute } from "@/lib/train-route"
import { cn } from "@/lib/utils"

type TrainsManagerProps = {
  trains: Train[]
  currentUserId: string
}

const dateFormatter = new Intl.DateTimeFormat("en", { dateStyle: "medium" })

function validateTrain(
  code: string,
  name: string,
  trains: Train[],
  ignoreId?: string
) {
  if (!code) {
    return "Train code is required."
  }

  if (code.length > 32) {
    return "Train code must be 32 characters or fewer."
  }

  if (!name) {
    return "Train name is required."
  }

  if (name.length > 80) {
    return "Train name must be 80 characters or fewer."
  }

  const duplicate = trains.some(
    (train) => train._id !== ignoreId && train.code === code
  )

  if (duplicate) {
    return "A train with this code already exists."
  }

  return null
}

export function TrainsManager({ trains, currentUserId }: TrainsManagerProps) {
  const [items, setItems] = useState(trains)
  const [viewing, setViewing] = useState<Train | null>(null)
  const [editing, setEditing] = useState<Train | null>(null)
  const [deleting, setDeleting] = useState<Train | null>(null)
  const [editCode, setEditCode] = useState("")
  const [editName, setEditName] = useState("")
  const [editError, setEditError] = useState<string | null>(null)

  function assignmentFor(train: Train) {
    if (train.operatorId === null) {
      return "Unassigned"
    }

    return train.operatorId === currentUserId
      ? "Assigned to you"
      : "Assigned to another operator"
  }

  function openEdit(train: Train) {
    setEditing(train)
    setEditCode(train.code)
    setEditName(train.name)
    setEditError(null)
  }

  function handleEditSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!editing) {
      return
    }

    const code = editCode.trim()
    const name = editName.trim()
    const error = validateTrain(code, name, items, editing._id)

    if (error) {
      setEditError(error)
      return
    }

    setItems((current) =>
      current.map((train) =>
        train._id === editing._id
          ? {
              ...train,
              code,
              name,
              updatedAt: new Date().toISOString(),
            }
          : train
      )
    )
    setEditing(null)
  }

  function handleDelete() {
    if (!deleting) {
      return
    }

    setItems((current) =>
      current.filter((train) => train._id !== deleting._id)
    )
    setDeleting(null)
  }

  return (
    <>
      <Card className="gap-0 overflow-hidden py-0">
        <CardHeader className="border-b border-white/10 px-5 py-4">
          <CardTitle>All trains</CardTitle>
          <CardDescription>
            {items.length} {items.length === 1 ? "train" : "trains"} in scope.
            View and edit details or remove a train; changes stay local to this
            session.
          </CardDescription>
        </CardHeader>

        {items.length > 0 ? (
          <ul className="divide-y divide-white/10">
            {items.map((train) => (
              <li
                key={train._id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-white/10 px-2 py-1 text-[11px] font-bold tracking-[0.04em] text-white ring-1 ring-white/15">
                      {train.code}
                    </span>
                    <p className="truncate text-[14px] font-semibold tracking-[-0.01em] text-white">
                      {train.name}
                    </p>
                  </div>
                  <p className="mt-1 text-[11.5px] text-white/60">
                    <span className="font-medium text-white/80">
                      {formatTrainRoute(resolveTrainRoute(train))}
                    </span>
                    <span aria-hidden="true" className="mx-1.5">
                      ·
                    </span>
                    {assignmentFor(train)}
                    <span aria-hidden="true" className="mx-1.5">
                      ·
                    </span>
                    Created {dateFormatter.format(new Date(train.createdAt))}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={`View ${train.name}`}
                    onClick={() => setViewing(train)}
                    className="text-white/70"
                  >
                    <Eye className="size-3.5" strokeWidth={2} />
                    View
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={`Edit ${train.name}`}
                    onClick={() => openEdit(train)}
                    className="text-white/70"
                  >
                    <Pencil className="size-3.5" strokeWidth={2} />
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    aria-label={`Delete ${train.name}`}
                    onClick={() => setDeleting(train)}
                    className="text-white/70"
                  >
                    <Trash2 className="size-3.5" strokeWidth={2} />
                    Delete
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center gap-2 px-5 py-12 text-center">
            <span className="grid size-11 place-items-center rounded-2xl bg-white/10 text-signal-300 ring-1 ring-white/10">
              <TrainFront className="size-5" strokeWidth={1.9} />
            </span>
            <p className="text-[14px] font-semibold text-white">
              No trains yet
            </p>
            <p className="max-w-sm text-[12.5px] leading-relaxed text-white/60">
              Add the first train to get started.
            </p>
            <Link
              href="/dashboard/trains/new"
              className={cn(
                "mt-1 inline-flex h-8 items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-3 text-[12.5px] font-medium text-white transition-colors hover:bg-white/10"
              )}
            >
              <Plus className="size-3.5" strokeWidth={2} />
              Add a train
            </Link>
          </div>
        )}
      </Card>

      <Dialog
        open={viewing !== null}
        onOpenChange={(open) => {
          if (!open) {
            setViewing(null)
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Train details</DialogTitle>
            <DialogDescription>
              Read-only details for this train.
            </DialogDescription>
          </DialogHeader>

          {viewing ? (
            <dl className="grid gap-3 text-[13px]">
              <div className="flex items-start justify-between gap-4">
                <dt className="text-white/55">Code</dt>
                <dd className="rounded-md bg-white/10 px-2 py-1 text-[11px] font-bold tracking-[0.04em] text-white ring-1 ring-white/15">
                  {viewing.code}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-4">
                <dt className="text-white/55">Name</dt>
                <dd className="text-right font-medium text-white">
                  {viewing.name}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-4">
                <dt className="text-white/55">Route</dt>
                <dd className="text-right font-medium text-white">
                  {formatTrainRoute(resolveTrainRoute(viewing))}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-4">
                <dt className="text-white/55">Operator</dt>
                <dd className="text-right text-white">
                  {assignmentFor(viewing)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-4">
                <dt className="text-white/55">Created</dt>
                <dd className="text-right text-white">
                  {dateFormatter.format(new Date(viewing.createdAt))}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-4">
                <dt className="text-white/55">Last updated</dt>
                <dd className="text-right text-white">
                  {dateFormatter.format(new Date(viewing.updatedAt))}
                </dd>
              </div>
            </dl>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setViewing(null)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) {
            setEditing(null)
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit train</DialogTitle>
            <DialogDescription>
              Update the train code or name. Changes stay local to this session.
            </DialogDescription>
          </DialogHeader>

          <form
            id="edit-train-form"
            onSubmit={handleEditSubmit}
            className="grid gap-4"
          >
            <div className="grid gap-2">
              <Label htmlFor="edit-train-code">Train code</Label>
              <Input
                id="edit-train-code"
                name="code"
                value={editCode}
                onChange={(event) => {
                  setEditCode(event.target.value)
                  setEditError(null)
                }}
                placeholder="e.g. TR-204"
                autoComplete="off"
                maxLength={32}
                required
                aria-invalid={Boolean(editError)}
                aria-describedby={editError ? "edit-train-error" : undefined}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="edit-train-name">Train name</Label>
              <Input
                id="edit-train-name"
                name="name"
                value={editName}
                onChange={(event) => {
                  setEditName(event.target.value)
                  setEditError(null)
                }}
                placeholder="e.g. Sundarban Express"
                autoComplete="off"
                maxLength={80}
                required
                aria-invalid={Boolean(editError)}
                aria-describedby={editError ? "edit-train-error" : undefined}
              />
            </div>

            {editError ? (
              <p
                id="edit-train-error"
                role="alert"
                className="rounded-lg bg-red-500/10 px-3 py-2 text-xs font-medium text-white"
              >
                {editError}
              </p>
            ) : null}
          </form>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditing(null)}
            >
              Cancel
            </Button>
            <Button type="submit" form="edit-train-form">
              Save changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDeleting(null)
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-red-500/10 text-red-300 ring-1 ring-red-400/20">
              <Trash2 />
            </AlertDialogMedia>
            <AlertDialogTitle>Delete this train?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting
                ? `${deleting.name} (${deleting.code}) will be removed from this list for the current session.`
                : "This train will be removed from the list for the current session."}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={handleDelete}>
              Delete train
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
