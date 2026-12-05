export function getSafeRedirectPath(
  value: string | string[] | undefined,
  fallback = "/"
) {
  const raw = Array.isArray(value) ? value[0] : value
  const trimmed = raw?.trim()

  if (
    !trimmed ||
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\")
  ) {
    return fallback
  }

  return trimmed
}

export function buildAuthHref(
  authPath: "/login" | "/register",
  redirectTo?: string | null
) {
  if (!redirectTo || redirectTo === "/") {
    return authPath
  }

  const safePath = getSafeRedirectPath(redirectTo, "")
  if (!safePath || safePath === "/") {
    return authPath
  }

  return `${authPath}?redirectTo=${encodeURIComponent(safePath)}`
}
