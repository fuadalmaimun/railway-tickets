import assert from "node:assert/strict";
import { test } from "node:test";

import { parseCreateTrainInput } from "./train.validation.ts";

test("accepts and trims a valid code and name", () => {
  assert.deepEqual(parseCreateTrainInput({ code: "  TR-204  ", name: "  Sundarban Express  " }), {
    ok: true,
    value: { code: "TR-204", name: "Sundarban Express" },
  });
});

test("rejects a non-object body", () => {
  for (const body of [null, undefined, "text", 42, ["TR-204"]]) {
    assert.deepEqual(parseCreateTrainInput(body), {
      ok: false,
      message: "Request body must be a JSON object.",
    });
  }
});

test("rejects unknown fields instead of ignoring them", () => {
  assert.deepEqual(
    parseCreateTrainInput({ code: "TR-204", name: "Express", createdBy: "x" }),
    { ok: false, message: "Unknown field(s): createdBy." }
  );
});

test("requires a non-empty code", () => {
  for (const code of [undefined, "", "   ", 42]) {
    assert.deepEqual(parseCreateTrainInput({ code, name: "Express" }), {
      ok: false,
      message: "Train code is required.",
    });
  }
});

test("rejects a code longer than 32 characters", () => {
  assert.deepEqual(
    parseCreateTrainInput({ code: "A".repeat(33), name: "Express" }),
    { ok: false, message: "Train code must be 32 characters or fewer." }
  );
});

test("requires a non-empty name", () => {
  for (const name of [undefined, "", "   ", 42]) {
    assert.deepEqual(parseCreateTrainInput({ code: "TR-204", name }), {
      ok: false,
      message: "Train name is required.",
    });
  }
});

test("rejects a name longer than 80 characters", () => {
  assert.deepEqual(
    parseCreateTrainInput({ code: "TR-204", name: "A".repeat(81) }),
    { ok: false, message: "Train name must be 80 characters or fewer." }
  );
});
