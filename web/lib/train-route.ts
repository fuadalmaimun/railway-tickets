export type TrainRouteInfo = {
  source: string
  destination: string | null
  stops: string[]
}

type TrainRouteSource = {
  code: string
  route?: {
    source?: string
    destination?: string
    stops?: string[]
  }
}

/**
 * Station codes used by the train-code convention (`DHK-CTG-101`). Trains
 * created through the API only store code and name, so the code is the only
 * route hint available for them.
 */
const STATION_NAMES: Record<string, string> = {
  DHK: "Dhaka",
  CTG: "Chattogram",
  SYL: "Sylhet",
  RJH: "Rajshahi",
  BOG: "Bogura",
  COX: "Cox's Bazar",
  DIN: "Dinajpur",
  JAM: "Jamalpur",
  JSR: "Jashore",
  KHU: "Khulna",
  RNG: "Rangpur",
  SAT: "Satkhira",
  TAN: "Tangail",
  CHA: "Chapainawabganj",
}

function stationName(code: string) {
  return STATION_NAMES[code] ?? code
}

export function resolveTrainRoute(train: TrainRouteSource): TrainRouteInfo | null {
  const storedSource = train.route?.source?.trim()
  const storedDestination = train.route?.destination?.trim()

  if (storedSource) {
    const stops = train.route?.stops?.filter(Boolean) ?? []

    return {
      source: storedSource,
      destination: storedDestination ?? null,
      stops:
        stops.length > 0
          ? stops
          : storedDestination
            ? [storedSource, storedDestination]
            : [storedSource],
    }
  }

  const parts = train.code.trim().toUpperCase().split("-").filter(Boolean)
  const [sourceCode, destinationCode] = parts

  if (!sourceCode || sourceCode.length !== 3) {
    return null
  }

  const source = stationName(sourceCode)
  const destination =
    destinationCode && /^[A-Z]{3}$/.test(destinationCode)
      ? stationName(destinationCode)
      : null

  return {
    source,
    destination,
    stops: destination ? [source, destination] : [source],
  }
}

export function formatTrainRoute(route: TrainRouteInfo | null) {
  if (!route) {
    return "Route not set"
  }

  return route.destination
    ? `${route.source} → ${route.destination}`
    : route.source
}
