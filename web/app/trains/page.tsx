import type { Metadata } from "next"

import { Navbar } from "@/components/navbar"

export const metadata: Metadata = {
  title: "Search trains | RailWay",
  description: "Search available train departures.",
}

export default function TrainsPage() {
  return (
    <div className="min-h-svh bg-paper">
      <Navbar />
      <main className="mx-auto w-full max-w-[1240px] px-4 py-10 sm:px-6 lg:px-8" />
    </div>
  )
}
