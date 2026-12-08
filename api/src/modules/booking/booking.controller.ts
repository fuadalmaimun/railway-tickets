import { ObjectId } from "mongodb";
import type { NextFunction, Request, Response } from "express";

import { FareNotSetError } from "../fare/fare.service.ts";
import type { Booking } from "./booking.model.ts";
import { createBooking, loadOwnBooking } from "./booking.service.ts";
import { parseCreateBookingInput } from "./booking.validation.ts";

/** Public shape: docs pin `id`, not the internal Mongo `_id`. */
export function serializeBooking(booking: Booking) {
  return {
    id: booking._id.toHexString(),
    userId: booking.userId.toHexString(),
    departureId: booking.departureId.toHexString(),
    status: booking.status,
    seats: booking.seats.map((seat) => ({
      seatNumber: seat.seatNumber,
      passengerName: seat.passengerName,
      priceMinor: seat.priceMinor ?? null,
    })),
    fareSnapshot: booking.fareSnapshot ?? null,
    totalMinor: booking.totalMinor ?? null,
    currency: booking.currency ?? null,
    expiresAt: booking.expiresAt.toISOString(),
    confirmationEmailSentAt:
      booking.confirmationEmailSentAt?.toISOString() ?? null,
    createdAt: booking.createdAt.toISOString(),
    updatedAt: booking.updatedAt.toISOString(),
  };
}

function sendError(
  res: Response,
  status: number,
  code: string,
  message: string
) {
  return res.status(status).json({ error: { code, message } });
}

export async function createBookingHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const user = req.user;

  if (!user) {
    return sendError(res, 401, "UNAUTHENTICATED", "Sign in to continue.");
  }

  const parsed = parseCreateBookingInput(req.body);

  if (!parsed.ok) {
    return sendError(res, 400, "VALIDATION_ERROR", parsed.message);
  }

  try {
    const booking = await createBooking(parsed.value, user);
    return res.status(201).json({ data: serializeBooking(booking) });
  } catch (error) {
    if (error instanceof FareNotSetError) {
      return sendError(res, 409, "FARE_NOT_SET", error.message);
    }
    return next(error);
  }
}

export async function getBookingByIdHandler(req: Request, res: Response) {
  const user = req.user;

  if (!user) {
    return sendError(res, 401, "UNAUTHENTICATED", "Sign in to continue.");
  }

  const id = req.params.id;
  if (typeof id !== "string" || !ObjectId.isValid(id)) {
    return sendError(res, 400, "INVALID_BOOKING_ID", "Invalid booking id.");
  }

  const booking = await loadOwnBooking(id, user);
  if (!booking) {
    return sendError(res, 404, "NOT_FOUND", "Booking not found.");
  }

  return res.json({ data: serializeBooking(booking) });
}
