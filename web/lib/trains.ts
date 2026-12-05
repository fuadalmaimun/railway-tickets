import { ObjectId, type Filter } from "mongodb"

import { mongoDb } from "@/lib/mongodb"
import { resolveTrainRoute, type TrainRouteInfo } from "@/lib/train-route"

export type TrainSearchFilters = {
  from?: string
  to?: string
  date?: string
}

export type TrainSearchResult = {
  id: string
  code: string
  name: string
  trainType: string | null
  sourceCode: string | null
  destinationCode: string | null
  route: TrainRouteInfo
  distance: number | null
  departureTime: string | null
  arrivalTime: string | null
  duration: string | null
  runningDays: string[]
  facilities: string[]
}

type SearchableTrain = {
  _id?: unknown
  code: string
  name: string
  trainType?: string
  route?: {
    source?: string
    destination?: string
    stops?: string[]
    distance?: number
  }
  schedule?: {
    departureTime?: string
    arrivalTime?: string
    duration?: string
    runningDays?: string[]
  }
  facilities?: string[]
}

const trains = mongoDb.collection<SearchableTrain>("trains")

const TRAIN_PROJECTION = {
  code: 1,
  name: 1,
  trainType: 1,
  route: 1,
  schedule: 1,
  facilities: 1,
} as const

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const

function normalize(value: string | undefined) {
  return value?.trim() ?? ""
}

function stationMatches(value: string, query: string) {
  return value.toLowerCase().includes(query.toLowerCase())
}

function routeMatchesStation(stops: string[], query: string) {
  return stops.some((stop) => stationMatches(stop, query))
}

function runsOnWeekday(runningDays: string[] | undefined, weekday: string) {
  return (
    runningDays?.some((day) => day.toLowerCase() === weekday.toLowerCase()) ??
    false
  )
}

function parseTravelDate(value: string | undefined) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null
  }

  const date = new Date(`${value}T00:00:00.000Z`)

  if (Number.isNaN(date.getTime())) {
    return null
  }

  return date.toISOString().slice(0, 10) === value ? date : null
}

function toSearchResult(train: SearchableTrain): TrainSearchResult | null {
  const route = resolveTrainRoute(train)

  if (!route) {
    return null
  }

  const codeParts = train.code.trim().toUpperCase().split("-")

  return {
    id: String(train._id ?? train.code),
    code: train.code,
    name: train.name,
    trainType: train.trainType ?? null,
    sourceCode: /^[A-Z]{3}$/.test(codeParts[0] ?? "") ? codeParts[0] : null,
    destinationCode: /^[A-Z]{3}$/.test(codeParts[1] ?? "")
      ? codeParts[1]
      : null,
    route,
    distance:
      typeof train.route?.distance === "number" ? train.route.distance : null,
    departureTime: train.schedule?.departureTime ?? null,
    arrivalTime: train.schedule?.arrivalTime ?? null,
    duration: train.schedule?.duration ?? null,
    runningDays: train.schedule?.runningDays ?? [],
    facilities: train.facilities ?? [],
  }
}

function compareResults(a: TrainSearchResult, b: TrainSearchResult) {
  if (a.departureTime && b.departureTime) {
    return a.departureTime.localeCompare(b.departureTime)
  }

  if (a.departureTime) {
    return -1
  }

  if (b.departureTime) {
    return 1
  }

  return a.name.localeCompare(b.name)
}

/**
 * Lists the trains that serve the submitted route and run on the submitted
 * weekday. Trains created through the dashboard only store code and name, so
 * their route falls back to the station codes in the train code. Each field
 * matches any station on the route, so partial names work in either field.
 */
export async function searchTrains(
  filters: TrainSearchFilters
): Promise<TrainSearchResult[]> {
  const from = normalize(filters.from)
  const to = normalize(filters.to)
  const travelDate = parseTravelDate(filters.date)
  const weekday = travelDate ? WEEKDAYS[travelDate.getUTCDay()] : null

  const candidates = await trains
    .find({}, { projection: TRAIN_PROJECTION })
    .toArray()

  return candidates
    .filter((train) => {
      if (weekday && !runsOnWeekday(train.schedule?.runningDays, weekday)) {
        return false
      }

      if (!from && !to) {
        return true
      }

      const route = resolveTrainRoute(train)

      if (!route) {
        return false
      }

      const fromOk = !from || routeMatchesStation(route.stops, from)
      const toOk = !to || routeMatchesStation(route.stops, to)

      return fromOk && toOk
    })
    .map(toSearchResult)
    .filter((train): train is TrainSearchResult => train !== null)
    .sort(compareResults)
}

export async function getTrainById(
  id: string
): Promise<TrainSearchResult | null> {
  const trimmed = id.trim()

  if (!trimmed) {
    return null
  }

  const filter = (
    ObjectId.isValid(trimmed)
      ? { $or: [{ _id: new ObjectId(trimmed) }, { _id: trimmed }] }
      : { _id: trimmed }
  ) as Filter<SearchableTrain>

  const train = await trains.findOne(filter, {
    projection: TRAIN_PROJECTION,
  })

  return train ? toSearchResult(train) : null
}
