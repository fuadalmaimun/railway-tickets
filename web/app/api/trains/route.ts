import { NextResponse } from "next/server"

import { getApiBaseUrl } from "@/lib/api"

export async function POST(request: Request) {
  const baseUrl = getApiBaseUrl()

  if (!baseUrl) {
    return NextResponse.json(
      {
        error: {
          code: "API_NOT_CONFIGURED",
          message: "The API URL is not configured.",
        },
      },
      { status: 500 }
    )
  }

  try {
    const body = await request.text()

    const response = await fetch(`${baseUrl}/trains`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: request.headers.get("cookie") ?? "",
      },
      body,
      cache: "no-store",
    })

    return new NextResponse(await response.text(), {
      status: response.status,
      headers: {
        "content-type":
          response.headers.get("content-type") ?? "application/json",
      },
    })
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "API_UNAVAILABLE",
          message: "Could not reach the API. Make sure it is running.",
        },
      },
      { status: 502 }
    )
  }
}
