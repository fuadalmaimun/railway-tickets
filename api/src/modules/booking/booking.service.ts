import { ObjectId } from "mongodb";
import type { AuthUser } from "../../middleware/auth.ts";
import {
  bookingCollection,
  HOLD_MINUTES,
  type Booking,
} from "./booking.model.ts";
import type { CreateBookingInput } from "./booking.validation.ts";

/**
 * Saves an unpaid booking. Fare, seat claims and payment are deliberately not
 * part of this step; the client must not call this endpoint yet.
 */
export async function createBooking(
  input: CreateBookingInput,
  user: AuthUser
): Promise<Booking> {
  const now = new Date();
  const booking: Booking = {
    _id: new ObjectId(),
    userId: new ObjectId(user.id),
    departureId: new ObjectId(input.departureId),
    status: "PENDING_PAYMENT",
    seats: input.seats,
    expiresAt: new Date(now.getTime() + HOLD_MINUTES * 60_000),
    confirmationEmailSentAt: null,
    createdAt: now,
    updatedAt: now,
  };

  await bookingCollection.insertOne(booking);

  return booking;
}
