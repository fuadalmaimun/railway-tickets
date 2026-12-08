export type CreateRouteInput = { origin: string; destination: string };
export type SetFareInput = { amountMinor: number; currency: string };

export type ParseResult<T> =
  | { ok: true; value: T }
  | { ok: false; message: string };

const routeFields = new Set(["origin", "destination"]);
const fareFields = new Set(["amountMinor", "currency"]);

function objectBody(body: unknown): Record<string, unknown> | null {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return null;
  }
  return body as Record<string, unknown>;
}

function unknownFields(record: Record<string, unknown>, allowed: Set<string>) {
  return Object.keys(record).filter((field) => !allowed.has(field));
}

function station(value: unknown, field: string): ParseResult<string> {
  if (typeof value !== "string" || value.trim().length === 0) {
    return { ok: false, message: `${field} is required.` };
  }
  const trimmed = value.trim();
  if (trimmed.length > 120) {
    return { ok: false, message: `${field} must be 120 characters or fewer.` };
  }
  return { ok: true, value: trimmed };
}

export function parseCreateRouteInput(body: unknown): ParseResult<CreateRouteInput> {
  const record = objectBody(body);
  if (!record) {
    return { ok: false, message: "Request body must be a JSON object." };
  }
  const extra = unknownFields(record, routeFields);
  if (extra.length > 0) {
    return { ok: false, message: `Unknown field(s): ${extra.join(", ")}.` };
  }
  const origin = station(record.origin, "Origin");
  if (!origin.ok) return origin;
  const destination = station(record.destination, "Destination");
  if (!destination.ok) return destination;
  if (origin.value === destination.value) {
    return { ok: false, message: "Origin and destination must differ." };
  }
  return { ok: true, value: { origin: origin.value, destination: destination.value } };
}

export function parseSetFareInput(body: unknown): ParseResult<SetFareInput> {
  const record = objectBody(body);
  if (!record) {
    return { ok: false, message: "Request body must be a JSON object." };
  }
  const extra = unknownFields(record, fareFields);
  if (extra.length > 0) {
    return { ok: false, message: `Unknown field(s): ${extra.join(", ")}.` };
  }
  if (
    typeof record.amountMinor !== "number" ||
    !Number.isInteger(record.amountMinor) ||
    record.amountMinor < 1
  ) {
    return { ok: false, message: "amountMinor must be an integer of at least 1." };
  }
  if (
    typeof record.currency !== "string" ||
    !/^[A-Z]{3}$/.test(record.currency)
  ) {
    return { ok: false, message: "currency must be a 3-letter uppercase code." };
  }
  return {
    ok: true,
    value: { amountMinor: record.amountMinor, currency: record.currency },
  };
}
