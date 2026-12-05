const WEEKDAYS = [
  "Saturday",
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
]

export function durationMinutes(value: string | null) {
  if (!value) {
    return null
  }

  const hours = /(\d+)\s*hour/i.exec(value)?.[1]
  const minutes = /(\d+)\s*minute/i.exec(value)?.[1]

  if (hours === undefined && minutes === undefined) {
    return null
  }

  return Number(hours ?? 0) * 60 + Number(minutes ?? 0)
}

export function shortDuration(value: string | null) {
  const total = durationMinutes(value)

  if (total === null) {
    return null
  }

  const hours = Math.floor(total / 60)
  const minutes = total % 60
  const parts = []

  if (hours > 0) {
    parts.push(`${hours}h`)
  }

  if (minutes > 0 || parts.length === 0) {
    parts.push(`${minutes}m`)
  }

  return parts.join(" ")
}

export function offDayLabel(runningDays: string[]) {
  if (runningDays.length === 0) {
    return null
  }

  const running = new Set(runningDays.map((day) => day.toLowerCase()))
  const offDays = WEEKDAYS.filter((day) => !running.has(day.toLowerCase()))

  if (offDays.length === 0) {
    return "No off day"
  }

  return `Off day: ${offDays.join(", ")}`
}

export function stopLabel(stops: string[]) {
  const intermediate = Math.max(0, stops.length - 2)

  return intermediate === 0
    ? "Direct"
    : `${intermediate} stop${intermediate === 1 ? "" : "s"}`
}
