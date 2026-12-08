import assert from "node:assert/strict";
import { test } from "node:test";

import { isVerifiedSuccess, matchesMinorUnits } from "./sslcommerz.ts";

test("accepts only provider success statuses", () => {
  assert.equal(isVerifiedSuccess({ status: "VALID" }), true);
  assert.equal(isVerifiedSuccess({ status: "VALIDATED" }), true);
  assert.equal(isVerifiedSuccess({ status: "FAILED" }), false);
  assert.equal(isVerifiedSuccess({ status: 1 }), false);
});

test("compares provider amounts in minor units without floats", () => {
  assert.equal(matchesMinorUnits("500.00", 50000), true);
  assert.equal(matchesMinorUnits(500, 50000), true);
  assert.equal(matchesMinorUnits("499.99", 50000), false);
  assert.equal(matchesMinorUnits("abc", 50000), false);
});
