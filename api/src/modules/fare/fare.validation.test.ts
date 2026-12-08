import assert from "node:assert/strict";
import { test } from "node:test";

import {
  parseCreateRouteInput,
  parseSetFareInput,
} from "./fare.validation.ts";

test("accepts and trims a route", () => {
  assert.deepEqual(
    parseCreateRouteInput({ origin: " Dhaka ", destination: " Chittagong " }),
    { ok: true, value: { origin: "Dhaka", destination: "Chittagong" } }
  );
});

test("rejects invalid routes", () => {
  for (const body of [
    null,
    "text",
    { origin: "", destination: "Chittagong" },
    { origin: "Dhaka", destination: "Dhaka" },
    { origin: "Dhaka", destination: "Chittagong", active: true },
  ]) {
    assert.equal(parseCreateRouteInput(body).ok, false);
  }
});

test("accepts a positive integer fare with a currency code", () => {
  assert.deepEqual(parseSetFareInput({ amountMinor: 50000, currency: "BDT" }), {
    ok: true,
    value: { amountMinor: 50000, currency: "BDT" },
  });
});

test("rejects zero, negative, fractional and unknown fare fields", () => {
  for (const amountMinor of [0, -1, 1.5, "50000", undefined]) {
    assert.equal(parseSetFareInput({ amountMinor, currency: "BDT" }).ok, false);
  }
  for (const currency of ["bdt", "BD", "USDT", 500]) {
    assert.equal(parseSetFareInput({ amountMinor: 100, currency }).ok, false);
  }
  assert.equal(
    parseSetFareInput({ amountMinor: 100, currency: "BDT", routeId: "x" }).ok,
    false
  );
});
