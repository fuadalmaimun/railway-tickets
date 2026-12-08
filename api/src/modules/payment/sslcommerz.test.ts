import assert from "node:assert/strict";
import { test } from "node:test";

import {
  extractCallbackParams,
  extractPaymentInitPayload,
} from "./payment.controller.ts";
import { callbackUrls } from "./payment.service.ts";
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

test("points SSLCommerz browser callbacks to API verification endpoints", () => {
  const urls = callbackUrls();

  assert.equal(urls.success_url.endsWith("/payments/sslcommerz/success"), true);
  assert.equal(urls.fail_url.endsWith("/payments/sslcommerz/fail"), true);
  assert.equal(urls.cancel_url.endsWith("/payments/sslcommerz/cancel"), true);
  assert.equal(urls.ipn_url.endsWith("/payments/sslcommerz/ipn"), true);
});

test("extracts callback parameters from POST form body and GET query", () => {
  assert.deepEqual(
    extractCallbackParams({
      body: {
        tran_id: "TXN-123",
        val_id: "VAL-456",
        amount: "500.00",
        currency: "BDT",
      },
      query: {},
    }),
    {
      tranId: "TXN-123",
      valId: "VAL-456",
      amount: "500.00",
      currency: "BDT",
    }
  );

  assert.deepEqual(
    extractCallbackParams({
      body: undefined,
      query: {
        tran_id: "TXN-789",
        val_id: "VAL-012",
        amount: "1000.00",
        currency: "BDT",
      },
    }),
    {
      tranId: "TXN-789",
      valId: "VAL-012",
      amount: "1000.00",
      currency: "BDT",
    }
  );
});

test("extracts payment init client payload safely", () => {
  assert.deepEqual(
    extractPaymentInitPayload({
      body: {
        trainId: "6b13991361436cbae0797fd1",
        origin: "Dhaka",
        destination: "Chattogram",
        seatIds: [1, 2],
        selectedClass: "Single class",
      },
    }),
    {
      trainId: "6b13991361436cbae0797fd1",
      origin: "Dhaka",
      destination: "Chattogram",
      seatIds: [1, 2],
      selectedClass: "Single class",
    }
  );

  assert.deepEqual(extractPaymentInitPayload({ body: undefined }), {
    trainId: null,
    origin: null,
    destination: null,
    seatIds: [],
    selectedClass: null,
  });
});
