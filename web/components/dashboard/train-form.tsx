"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { Check, LoaderCircle } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

type TrainFormProps = {
  operatorName?: string | null
}

type ApiErrorBody = {
  error?: {
    code?: string
    message?: string
  }
}

export function TrainForm({ operatorName }: TrainFormProps) {
  const [code, setCode] = useState("")
  const [name, setName] = useState("")
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    setSaving(true)
    setSaved(false)
    setError(null)

    try {
      const response = await fetch("/api/trains", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim(), name: name.trim() }),
      })

      const body = (await response
        .json()
        .catch(() => null)) as ApiErrorBody | null

      if (!response.ok) {
        setError(body?.error?.message ?? "Could not save the train.")
        return
      }

      setCode("")
      setName("")
      setSaved(true)
    } catch {
      setError("Could not reach the API. Make sure it is running.")
    } finally {
      setSaving(false)
    }
  }

  function handleClear() {
    setCode("")
    setName("")
    setSaved(false)
    setError(null)
  }

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle>Train details</CardTitle>
        <CardDescription>
          A train has a unique code, a name, and one optional operator.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form id="train-form" onSubmit={handleSubmit} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="train-code">Train code</Label>
            <Input
              id="train-code"
              name="code"
              value={code}
              onChange={(event) => {
                setCode(event.target.value)
                setSaved(false)
                setError(null)
              }}
              placeholder="e.g. TR-204"
              autoComplete="off"
              maxLength={32}
              required
              disabled={saving}
            />
            <p className="text-xs text-muted-foreground">
              Must be unique. It identifies the train across the platform.
            </p>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="train-name">Train name</Label>
            <Input
              id="train-name"
              name="name"
              value={name}
              onChange={(event) => {
                setName(event.target.value)
                setSaved(false)
                setError(null)
              }}
              placeholder="e.g. Sundarban Express"
              autoComplete="off"
              maxLength={80}
              required
              disabled={saving}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="train-operator">Assigned operator</Label>
            <Input
              id="train-operator"
              value={operatorName ?? "Unassigned"}
              readOnly
              className="bg-muted/50"
            />
            <p className="text-xs text-muted-foreground">
              {operatorName
                ? "This train will be linked to your operator account."
                : "An admin assigns the operator after the train is created."}
            </p>
          </div>

          <p className="rounded-lg bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
            Every departure has 100 seats. Capacity and fares are not set on the
            train.
          </p>

          {saved ? (
            <div
              role="status"
              className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700"
            >
              <span className="flex items-center gap-2">
                <Check className="size-3.5" />
                Train saved.
              </span>
              <Link
                href="/dashboard/trains"
                className="font-semibold underline underline-offset-2 hover:text-emerald-900"
              >
                View trains
              </Link>
            </div>
          ) : null}

          {error ? (
            <p
              role="alert"
              className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
            >
              {error}
            </p>
          ) : null}
        </form>
      </CardContent>

      <CardFooter className="justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={handleClear}
          disabled={saving}
        >
          Clear
        </Button>
        <Button type="submit" form="train-form" disabled={saving}>
          {saving ? (
            <LoaderCircle className="animate-spin" data-icon="inline-start" />
          ) : null}
          {saving ? "Saving..." : "Save train"}
        </Button>
      </CardFooter>
    </Card>
  )
}
