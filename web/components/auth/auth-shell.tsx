import type { ReactNode } from "react"
import Image from "next/image"
import Link from "next/link"
import { ArrowLeft, ShieldCheck, Ticket, Wallet } from "lucide-react"

import { BrandMark } from "@/components/brand-mark"

const trustPoints = [
  { icon: ShieldCheck, label: "Verified passenger account" },
  { icon: Wallet, label: "Secure online payment" },
  { icon: Ticket, label: "Ticket delivered by email" },
]

export function AuthShell({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <main className="relative min-h-svh overflow-hidden bg-paper">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 -left-32 size-[520px] rounded-full bg-rail-200/40 blur-3xl" />
        <div className="absolute -right-40 -bottom-48 size-[560px] rounded-full bg-signal-300/25 blur-3xl" />
      </div>

      <div className="relative mx-auto flex min-h-svh w-full max-w-6xl flex-col px-4 py-5 sm:px-6 lg:px-8">
        <header className="flex items-center justify-between">
          <Link
            href="/"
            aria-label="RailWay home"
            className="group flex items-center gap-2.5 rounded-xl px-1 py-1 outline-none focus-visible:ring-2 focus-visible:ring-rail-500/40 focus-visible:ring-offset-2"
          >
            <BrandMark className="size-9 transition-transform duration-300 group-hover:-translate-y-0.5" />
            <span className="text-[19px] font-semibold tracking-[-0.045em] text-rail-950">
              RailWay
            </span>
          </Link>

          <Link
            href="/"
            className="inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium text-slate-500 transition-colors hover:bg-white/70 hover:text-rail-950 focus-visible:ring-2 focus-visible:ring-rail-500/40 focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            <ArrowLeft className="size-3.5" strokeWidth={2} />
            Back to home
          </Link>
        </header>

        <div className="grid flex-1 items-center gap-8 py-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:py-10">
          <section className="relative hidden min-h-[620px] overflow-hidden rounded-[32px] bg-rail-950 lg:block">
            <Image
              src="/images/hero-train.jpg"
              alt=""
              fill
              priority
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-rail-950 via-rail-950/55 to-rail-950/10" />
            <div className="absolute inset-0 ring-1 ring-white/10 ring-inset" />

            <div className="relative flex h-full flex-col justify-between p-8 xl:p-10">
              <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-semibold tracking-[0.16em] text-white/80 uppercase backdrop-blur">
                <span className="size-1.5 rounded-full bg-signal-400" />
                {eyebrow}
              </div>

              <div>
                <h1 className="max-w-md text-[42px] leading-[0.98] font-semibold tracking-[-0.055em] text-white xl:text-[50px]">
                  {title}
                </h1>
                <p className="mt-4 max-w-sm text-[14.5px] leading-relaxed text-white/65">
                  {description}
                </p>

                <ul className="mt-7 space-y-2.5">
                  {trustPoints.map(({ icon: Icon, label }) => (
                    <li
                      key={label}
                      className="flex items-center gap-2.5 text-[13px] font-medium text-white/80"
                    >
                      <span className="grid size-6 place-items-center rounded-full bg-white/10 text-signal-400 ring-1 ring-white/10">
                        <Icon className="size-3.5" strokeWidth={1.9} />
                      </span>
                      {label}
                    </li>
                  ))}
                </ul>

                <a
                  href="https://commons.wikimedia.org/wiki/File:Series-N700a-Mt.Fuji.jpg"
                  target="_blank"
                  rel="noreferrer"
                  className="mt-8 inline-block text-[10px] font-medium text-white/35 transition-colors hover:text-white/70"
                >
                  Photo: MaedaAkihiko · CC BY-SA 4.0
                </a>
              </div>
            </div>
          </section>

          <section className="w-full max-w-md justify-self-center lg:max-w-none lg:justify-self-end">
            {children}
          </section>
        </div>
      </div>
    </main>
  )
}
