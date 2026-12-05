import Link from "next/link"
import { ShieldX } from "lucide-react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export default function DashboardForbidden() {
  return (
    <div className="mx-auto max-w-lg py-8 sm:py-12">
      <Card className="items-center py-10 text-center">
        <CardHeader className="justify-items-center">
          <span className="grid size-14 place-items-center rounded-2xl bg-red-500/10 text-red-300 ring-1 ring-red-400/20">
            <ShieldX className="size-6" strokeWidth={1.8} />
          </span>

          <p className="mt-2 text-[10px] font-bold tracking-[0.16em] text-white/50 uppercase">
            403 · Forbidden
          </p>
          <CardTitle className="max-w-sm text-[24px] leading-tight font-semibold tracking-[-0.04em] text-white">
            You do not have access to this page.
          </CardTitle>
          <CardDescription className="max-w-sm text-[13px] leading-relaxed text-white/70">
            Your role does not include this area. Admin and operator workspaces are
            separated by role.
          </CardDescription>
        </CardHeader>

        <CardContent className="mt-2 flex flex-wrap items-center justify-center gap-2">
          <Link
            href="/"
            className="inline-flex h-9 items-center justify-center rounded-full border border-white/20 bg-white/5 px-4 text-[13px] font-semibold text-white transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/30 focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            Back to home
          </Link>
        </CardContent>
      </Card>
    </div>
  )
}
