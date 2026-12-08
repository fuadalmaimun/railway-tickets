import assert from "node:assert/strict";
import { test } from "node:test";
import { ObjectId } from "mongodb";

import { serializeBooking } from "./booking.controller.ts";
import type { Booking } from "./booking.model.ts";

function makeBooking(): Booking {
  const now = new Date("2026-12-08T10:00:00.000Z");
  return {
    _id: new ObjectId("6b0e574d38a9ffb2e58dbc9a"),
    userId: new ObjectId("6b10086826cb94dd21a8afcd"),
    departureId: new ObjectId("6b13991361436cbae0797fd1"),
    status: "PENDING_PAYMENT",
    seats: [{ seatNumber: 4, passengerName: "Jane Doe", priceMinor: 50000 }],
    fareSnapshot: { amountMinorPerSeat: 50000, currency: "BDT" },
    totalMinor: 50000,
    currency: "BDT",
    expiresAt: new Date("2026-12-08T10:10:00.000Z"),
    confirmationEmailSentAt: null,
    createdAt: now,
    updatedAt: now,
  };
}

test("returns the booking id and never leaks the internal _id", () => {
  const response = serializeBooking(makeBooking());

  assert.equal(response.id, "6b0e574d38a9ffb2e58dbc9a");
  assert.equal("_id" in response, false);
  assert.equal(response.userId, "6b10086826cb94dd21a8afcd");
  assert.equal(response.departureId, "6b13991361436cbae0797fd1");
  assert.equal(response.status, "PENDING_PAYMENT");
  assert.deepEqual(response.seats, [
    { seatNumber: 4, passengerName: "Jane Doe", priceMinor: 50000 },
  ]);
  assert.deepEqual(response.fareSnapshot, {
    amountMinorPerSeat: 50000,
    currency: "BDT",
  });
  assert.equal(response.totalMinor, 50000);
  assert.equal(response.currency, "BDT");
  assert.equal(response.expiresAt, "2026-12-08T10:10:00.000Z");
  assert.equal(response.confirmationEmailSentAt, null);
  assert.equal(response.createdAt, "2026-12-08T10:00:00.000Z");
  assert.equal(response.updatedAt, "2026-12-08T10:00:00.000Z");
});
