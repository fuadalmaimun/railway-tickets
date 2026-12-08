import { ObjectId } from "mongodb";
import type { AuthUser } from "../../middleware/auth.ts";
import { FareNotSetError, findFareForTrain } from "../fare/fare.service.ts";
import {
  bookingCollection,
  HOLD_MINUTES,
  type Booking,
} from "./booking.model.ts";
import type { CreateBookingInput } from "./booking.validation.ts";

/**
 * Saves an unpaid booking. The fare is loaded and snapshotted server-side;
 * seat claims and lazy expiry release are not part of this prototype step.
 */
export async function createBooking(
  input: CreateBookingInput,
  user: AuthUser
): Promise<Booking> {
  const departureId = new ObjectId(input.departureId);
  const fare = await findFareForTrain(departureId);

  if (!fare) {
    throw new FareNotSetError();
  }

  const now = new Date();
  const booking: Booking = {
    _id: new ObjectId(),
    userId: new ObjectId(user.id),
    departureId,
    status: "PENDING_PAYMENT",
    seats: input.seats.map((seat) => ({
      ...seat,
      priceMinor: fare.amountMinor,
    })),
    fareSnapshot: {
      amountMinorPerSeat: fare.amountMinor,
      currency: fare.currency,
    },
    totalMinor: fare.amountMinor * input.seats.length,
    currency: fare.currency,
    expiresAt: new Date(now.getTime() + HOLD_MINUTES * 60_000),
    confirmationEmailSentAt: null,
    createdAt: now,
    updatedAt: now,
  };

  await bookingCollection.insertOne(booking);

  return booking;
}

export async function loadOwnBooking(
  id: string,
  user: AuthUser
): Promise<Booking | null> {
  if (!ObjectId.isValid(id)) {
    return null;
  }

  const booking = await bookingCollection.findOne({ _id: new ObjectId(id) });

  if (!booking || !booking.userId.equals(new ObjectId(user.id))) {
    return null;
  }

  return booking;
}
