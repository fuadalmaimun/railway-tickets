import assert from "node:assert/strict";
import { test } from "node:test";

import { parseCreateBookingInput } from "./booking.validation.ts";

const departureId = "6b0e574d38a9ffb2e58dbc9a";

test("accepts a valid departure and seats, trimming names", () => {
  assert.deepEqual(
    parseCreateBookingInput({
      departureId,
      seats: [
        { seatNumber: 2, passengerName: "  Jane Doe  " },
        { seatNumber: 7, passengerName: "John Roe" },
      ],
    }),
    {
      ok: true,
      value: {
        departureId,
        seats: [
          { seatNumber: 2, passengerName: "Jane Doe" },
          { seatNumber: 7, passengerName: "John Roe" },
        ],
      },
    }
  );
});

test("rejects a non-object body", () => {
  for (const body of [null, undefined, "text", 42, [1]]) {
    assert.deepEqual(parseCreateBookingInput(body), {
      ok: false,
      message: "Request body must be a JSON object.",
    });
  }
});

test("rejects client-supplied money, status or user fields", () => {
  assert.deepEqual(
    parseCreateBookingInput({
      departureId,
      seats: [{ seatNumber: 1, passengerName: "Jane" }],
      totalMinor: 500,
      status: "CONFIRMED",
      userId: "6b10086826cb94dd21a8afcd",
    }),
    {
      ok: false,
      message: "Unknown field(s): totalMinor, status, userId.",
    }
  );
});

test("requires a valid departureId", () => {
  for (const value of [undefined, "", "bad-id", 42]) {
    assert.deepEqual(
      parseCreateBookingInput({
        departureId: value,
        seats: [{ seatNumber: 1, passengerName: "Jane" }],
      }),
      { ok: false, message: "A valid departureId is required." }
    );
  }
});

test("requires at least one seat", () => {
  for (const seats of [undefined, [], "1"]) {
    assert.deepEqual(parseCreateBookingInput({ departureId, seats }), {
      ok: false,
      message: "At least one seat is required.",
    });
  }
});

test("rejects duplicate seat numbers", () => {
  assert.deepEqual(
    parseCreateBookingInput({
      departureId,
      seats: [
        { seatNumber: 3, passengerName: "Jane" },
        { seatNumber: 3, passengerName: "John" },
      ],
    }),
    { ok: false, message: "Seat 3 appears more than once." }
  );
});

test("rejects invalid seat numbers and extra seat fields", () => {
  for (const seatNumber of [0, 101, 1.5, "1", undefined]) {
    assert.equal(
      parseCreateBookingInput({
        departureId,
        seats: [{ seatNumber, passengerName: "Jane" }],
      }).ok,
      false
    );
  }

  assert.deepEqual(
    parseCreateBookingInput({
      departureId,
      seats: [{ seatNumber: 1, passengerName: "Jane", priceMinor: 500 }],
    }),
    { ok: false, message: "Seat 1 has unknown field(s): priceMinor." }
  );
});

test("requires a non-empty passenger name within the length limit", () => {
  for (const passengerName of [undefined, "", "   ", 42]) {
    assert.equal(
      parseCreateBookingInput({
        departureId,
        seats: [{ seatNumber: 1, passengerName }],
      }).ok,
      false
    );
  }

  assert.deepEqual(
    parseCreateBookingInput({
      departureId,
      seats: [{ seatNumber: 1, passengerName: "A".repeat(81) }],
    }),
    {
      ok: false,
      message: "Seat 1 passenger name must be 80 characters or fewer.",
    }
  );
});
