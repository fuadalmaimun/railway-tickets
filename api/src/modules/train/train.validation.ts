export type CreateTrainInput = {
  code: string;
  name: string;
};

export type ParseResult =
  | { ok: true; value: CreateTrainInput }
  | { ok: false; message: string };

const allowedFields = new Set(["code", "name"]);

export function parseCreateTrainInput(body: unknown): ParseResult {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { ok: false, message: "Request body must be a JSON object." };
  }

  const record = body as Record<string, unknown>;
  const unknownFields = Object.keys(record).filter(
    (field) => !allowedFields.has(field)
  );

  if (unknownFields.length > 0) {
    return {
      ok: false,
      message: `Unknown field(s): ${unknownFields.join(", ")}.`,
    };
  }

  if (typeof record.code !== "string" || record.code.trim().length === 0) {
    return { ok: false, message: "Train code is required." };
  }

  if (record.code.trim().length > 32) {
    return { ok: false, message: "Train code must be 32 characters or fewer." };
  }

  if (typeof record.name !== "string" || record.name.trim().length === 0) {
    return { ok: false, message: "Train name is required." };
  }

  if (record.name.trim().length > 80) {
    return { ok: false, message: "Train name must be 80 characters or fewer." };
  }

  return {
    ok: true,
    value: { code: record.code.trim(), name: record.name.trim() },
  };
}
