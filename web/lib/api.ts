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

export type CreateBookingRequest = {
  departureId: string
  seats: Array<{ seatNumber: number; passengerName: string }>
}

export type SavedBooking = {
  id: string
  userId: string
  departureId: string
  status: string
  seats: Array<{
    seatNumber: number
    passengerName: string
    priceMinor: number | null
  }>
  fareSnapshot: { amountMinorPerSeat: number; currency: string } | null
  totalMinor: number | null
  currency: string | null
  expiresAt: string
  confirmationEmailSentAt: string | null
  createdAt: string
  updatedAt: string
}

type CreateBookingResult =
  | { ok: true; booking: SavedBooking }
  | { ok: false; message: string }

type BookingResult =
  | { ok: true; booking: SavedBooking }
  | { ok: false; message: string; notFound: boolean }

type PaymentInitResult =
  | { ok: true; redirectUrl: string }
  | { ok: false; message: string }

export type InitiatePaymentPayload = {
  trainId: string
  origin: string
  destination: string
  seatIds: number[]
  selectedClass: string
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

/** Sends the booking form to the Express API using the browser session cookie. */
export async function createBooking(
  input: CreateBookingRequest
): Promise<CreateBookingResult> {
  const baseUrl = getApiBaseUrl()

  if (!baseUrl) {
    return { ok: false, message: "The API URL is not configured." }
  }

  try {
    const response = await fetch(`${baseUrl}/bookings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(input),
    })

    const body = (await response.json().catch(() => null)) as
      | { data?: SavedBooking }
      | ApiErrorResponse
      | null

    if (!response.ok) {
      return {
        ok: false,
        message:
          (body as ApiErrorResponse | null)?.error?.message ??
          "Could not save the booking.",
      }
    }

    const booking = (body as { data?: SavedBooking } | null)?.data
    if (typeof booking?.id !== "string" || booking.id.length === 0) {
      return { ok: false, message: "The API did not return a booking ID." }
    }

    return { ok: true, booking }
  } catch {
    return {
      ok: false,
      message: "Could not reach the API. Make sure it is running.",
    }
  }
}

/** Loads the signed-in passenger's own booking for the review page. */
export async function getBookingById(id: string): Promise<BookingResult> {
  const baseUrl = getApiBaseUrl()

  if (!baseUrl) {
    return { ok: false, message: "The API URL is not configured.", notFound: false }
  }

  try {
    const response = await fetch(`${baseUrl}/bookings/${encodeURIComponent(id)}`, {
      credentials: "include",
      cache: "no-store",
    })

    const body = (await response.json().catch(() => null)) as
      | { data?: SavedBooking }
      | ApiErrorResponse
      | null

    if (response.status === 404) {
      return { ok: false, message: "Booking not found.", notFound: true }
    }

    if (!response.ok) {
      return {
        ok: false,
        message:
          (body as ApiErrorResponse | null)?.error?.message ??
          "Could not load the booking.",
        notFound: false,
      }
    }

    const booking = (body as { data?: SavedBooking } | null)?.data
    if (typeof booking?.id !== "string" || booking.id.length === 0) {
      return { ok: false, message: "The API returned an invalid booking.", notFound: false }
    }

    return { ok: true, booking }
  } catch {
    return {
      ok: false,
      message: "Could not reach the API. Make sure it is running.",
      notFound: false,
    }
  }
}

/** Starts a sandbox payment session and returns the gateway redirect URL. */
export async function initiatePayment(
  id: string,
  payload?: InitiatePaymentPayload
): Promise<PaymentInitResult> {
  const baseUrl = getApiBaseUrl()

  if (!baseUrl) {
    return { ok: false, message: "The API URL is not configured." }
  }

  try {
    const response = await fetch(
      `${baseUrl}/bookings/${encodeURIComponent(id)}/payments`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload ?? {}),
      }
    )

    const body = (await response.json().catch(() => null)) as
      | { data?: { redirectUrl?: string } }
      | ApiErrorResponse
      | null

    if (!response.ok) {
      return {
        ok: false,
        message:
          (body as ApiErrorResponse | null)?.error?.message ??
          "Could not start the payment.",
      }
    }

    const redirectUrl = (body as { data?: { redirectUrl?: string } } | null)
      ?.data?.redirectUrl
    if (typeof redirectUrl !== "string" || !redirectUrl.startsWith("https://")) {
      return { ok: false, message: "The API did not return a payment URL." }
    }

    return { ok: true, redirectUrl }
  } catch {
    return {
      ok: false,
      message: "Could not reach the API. Make sure it is running.",
    }
  }
}
