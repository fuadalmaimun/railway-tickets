import SSLCommerzPayment from "sslcommerz-lts";

export function createProvider(): SSLCommerzPayment {
  const storeId = process.env.SSLCOMMERZ_STORE_ID;
  const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD;

  if (!storeId || !storePassword) {
    throw new Error("Payment provider credentials are not configured.");
  }

  return new SSLCommerzPayment(
    storeId,
    storePassword,
    process.env.SSLCOMMERZ_STORE_IS_LIVE === "true"
  );
}

export function isVerifiedSuccess(response: Record<string, unknown>): boolean {
  const status =
    typeof response.status === "string" ? response.status.toUpperCase() : "";
  return status === "VALID" || status === "VALIDATED";
}

export function matchesMinorUnits(
  value: unknown,
  expectedMinor: number
): boolean {
  const numeric = typeof value === "number" ? value : Number(value);
  return (
    Number.isFinite(numeric) && Math.round(numeric * 100) === expectedMinor
  );
}
