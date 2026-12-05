export type Train = {
  _id: string
  code: string
  name: string
  operatorId: string | null
  createdBy: string
  createdAt: string
  updatedAt: string
  route?: {
    source?: string
    destination?: string
    stops?: string[]
  }
  schedule?: {
    runningDays?: string[]
  }
}

type TrainsResponse = {
  data: Train[]
}

type ApiErrorResponse = {
  error?: {
    code?: string
    message?: string
  }
}

/**
 * The dashboard reads through the Express API so the server-side ownership
 * checks are the same ones the browser form hits.
 */
export function getApiBaseUrl() {
  const configured =
    process.env.API_URL ??
    process.env.NEXT_PUBLIC_API_URL ??
    (process.env.NODE_ENV === "development"
      ? "http://localhost:5000/api/v1"
      : undefined)

  return configured?.replace(/\/$/, "") ?? null
}

export async function fetchTrains(cookie: string) {
  const baseUrl = getApiBaseUrl()

  if (!baseUrl) {
    return {
      ok: false as const,
      message: "The API URL is not configured.",
    }
  }

  try {
    const response = await fetch(`${baseUrl}/trains`, {
      headers: { cookie },
      cache: "no-store",
    })

    const body = (await response.json().catch(() => null)) as
      | TrainsResponse
      | ApiErrorResponse
      | null

    if (!response.ok) {
      return {
        ok: false as const,
        message:
          (body as ApiErrorResponse | null)?.error?.message ??
          "Could not load trains.",
      }
    }

    return {
      ok: true as const,
      trains: (body as TrainsResponse | null)?.data ?? [],
    }
  } catch {
    return {
      ok: false as const,
      message: "Could not reach the API. Make sure it is running.",
    }
  }
}
