"use client"

import { Fragment } from "react"
import Image from "next/image"
import Link from "next/link"
import type { Variants } from "motion/react"
import { motion, useReducedMotion } from "motion/react"
import {
  ArrowRight,
  Clock,
  CreditCard,
  MailCheck,
  Map,
  ShieldCheck,
  TrainFront,
} from "lucide-react"

import { BookingSearch } from "@/components/booking-search"
import heroTrainImage from "@/public/images/hero-train.jpg"

const trustIndicators = [
  { label: "Secure booking", icon: ShieldCheck },
  { label: "Easy payments", icon: CreditCard },
  { label: "Reliable journeys", icon: Clock },
]

const headlineWords =
  "Your Journey Begins With a Better Booking Experience.".split(" ")

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

const stagger: Variants = {
  hidden: {},
  show: {
    transition: { delayChildren: 0.1, staggerChildren: 0.07 },
  },
}

const rise: Variants = {
  hidden: { opacity: 0, y: 22 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.8, ease: EASE },
  },
}

const wordRise: Variants = {
  hidden: { y: "110%" },
  show: {
    y: 0,
    transition: { duration: 0.85, ease: EASE },
  },
}

export function Hero() {
  const reduceMotion = useReducedMotion()

  return (
    <section className="relative isolate overflow-hidden bg-rail-950 text-white lg:min-h-[calc(100svh-76px)]">
      <motion.div
        aria-hidden="true"
        initial={{ scale: reduceMotion ? 1 : 1.12 }}
        animate={{ scale: 1 }}
        transition={{ duration: 1.8, ease: EASE }}
        className="absolute inset-0"
      >
        <Image
          src={heroTrainImage}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-[50%_58%]"
        />
      </motion.div>

      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(to_top,rgba(7,27,47,0.96)_0%,rgba(7,27,47,0.58)_18%,rgba(7,27,47,0.1)_48%,rgba(7,27,47,0.32)_100%)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(100deg,rgba(7,27,47,0.93)_0%,rgba(7,27,47,0.74)_34%,rgba(7,27,47,0.3)_62%,rgba(7,27,47,0.02)_100%)]"
      />

      <div className="relative z-10 mx-auto flex w-full max-w-[1240px] flex-col px-4 pt-10 pb-10 sm:px-6 sm:pt-14 lg:min-h-[calc(100svh-76px)] lg:justify-between lg:px-8 lg:pt-10 lg:pb-12">
        <motion.div
          variants={stagger}
          initial={reduceMotion ? false : "hidden"}
          animate="show"
          className="max-w-[760px]"
        >
          <motion.div variants={rise}>
            <span className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/10 py-1.5 pr-4 pl-2 text-[12px] font-medium text-white/85 shadow-[0_1px_2px_rgba(0,0,0,0.12)] backdrop-blur-md">
              <span className="relative grid size-6 place-items-center rounded-full bg-signal-500/20 text-signal-300">
                <TrainFront className="size-3.5" strokeWidth={2} />
                <span className="absolute inset-0 rounded-full bg-signal-400/30 motion-safe:animate-ping" />
              </span>
              Railway travel, simplified
            </span>
          </motion.div>

          <h1 className="mt-6 text-[2.7rem] leading-[1.02] font-semibold tracking-[-0.05em] text-white sm:mt-7 sm:text-[3.5rem] lg:text-[3.7rem] xl:text-[4.35rem]">
            {headlineWords.map((word, index) => (
              <Fragment key={`${word}-${index}`}>
                <span className="inline-block overflow-hidden pb-[0.09em] align-bottom">
                  <motion.span variants={wordRise} className="inline-block">
                    {word}
                  </motion.span>
                </span>
                {index < headlineWords.length - 1 ? " " : null}
              </Fragment>
            ))}
          </h1>

          <motion.p
            variants={rise}
            className="mt-5 max-w-[33rem] text-[15px] leading-7 text-white/70 sm:mt-6 sm:text-[16.5px] sm:leading-8"
          >
            Search available departures, choose your exact seat, and pay
            securely in one simple flow. Your e-ticket arrives by email, ready
            for the journey.
          </motion.p>

          <motion.div
            variants={rise}
            className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center"
          >
            <Link
              href="/trains"
              className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-signal-500 px-6 text-[14px] font-semibold text-rail-950 shadow-[0_14px_34px_-14px_rgba(240,173,58,0.8)] transition-colors duration-200 hover:bg-signal-400 focus-visible:ring-2 focus-visible:ring-signal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-rail-950 focus-visible:outline-none"
            >
              Search Trains
              <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="/routes"
              className="group inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/20 bg-white/[0.06] px-6 text-[14px] font-medium text-white backdrop-blur-md transition-colors duration-200 hover:border-white/30 hover:bg-white/[0.12] focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:ring-offset-2 focus-visible:ring-offset-rail-950 focus-visible:outline-none"
            >
              <Map className="size-4 text-white/70" strokeWidth={1.8} />
              Explore Routes
            </Link>
          </motion.div>

          <motion.ul
            variants={rise}
            className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2.5"
          >
            {trustIndicators.map(({ label, icon: Icon }) => (
              <li
                key={label}
                className="flex items-center gap-1.5 text-[12.5px] font-medium text-white/65"
              >
                <Icon className="size-3.5 text-signal-400" strokeWidth={2} />
                {label}
              </li>
            ))}
          </motion.ul>
        </motion.div>

        <motion.div
          variants={rise}
          initial={reduceMotion ? false : "hidden"}
          animate="show"
          className="mt-10 lg:mt-0 lg:pt-10"
        >
          <BookingSearch />
          <div className="mt-3 flex flex-col items-center gap-2 sm:flex-row sm:justify-between">
            <p className="text-[11.5px] font-medium text-white/55">
              Seats are held for 10 minutes while you complete payment.
            </p>
            <a
              href="https://commons.wikimedia.org/wiki/File:Series-N700a-Mt.Fuji.jpg"
              target="_blank"
              rel="noreferrer"
              className="text-[10px] font-medium text-white/35 transition-colors hover:text-white/70"
            >
              Photo: MaedaAkihiko · CC BY-SA 4.0
            </a>
          </div>
        </motion.div>
      </div>

      <motion.div
        aria-hidden="true"
        initial={reduceMotion ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: reduceMotion ? 0 : [0, -8, 0] }}
        transition={{
          opacity: { delay: 0.9, duration: 0.9, ease: EASE },
          y: {
            delay: 1.6,
            duration: 8,
            repeat: Infinity,
            ease: "easeInOut",
          },
        }}
        className="pointer-events-none absolute top-[26%] right-8 hidden items-center gap-2.5 rounded-2xl border border-white/20 bg-rail-950/35 px-3.5 py-3 backdrop-blur-md xl:flex"
      >
        <span className="grid size-8 place-items-center rounded-xl bg-white/10 text-signal-300">
          <MailCheck className="size-4" strokeWidth={1.9} />
        </span>
        <span className="text-left">
          <span className="block text-[12.5px] font-semibold text-white">
            E-ticket in your inbox
          </span>
          <span className="block text-[11px] text-white/60">
            Ready for the journey
          </span>
        </span>
      </motion.div>
    </section>
  )
}
