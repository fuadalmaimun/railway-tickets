import { ObjectId } from "mongodb";
import { FareNotSetError, findFareForTrain } from "../fare/fare.service.js";
import { bookingCollection, HOLD_MINUTES, } from "./booking.model.js";
/**
 * Saves an unpaid booking. The fare is loaded and snapshotted server-side;
 * seat claims and lazy expiry release are not part of this prototype step.
 */
export async function createBooking(input, user) {
    const departureId = new ObjectId(input.departureId);
    const fare = await findFareForTrain(departureId);
    if (!fare) {
        throw new FareNotSetError();
    }
    const now = new Date();
    const booking = {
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
export async function loadOwnBooking(id, user) {
    if (!ObjectId.isValid(id)) {
        return null;
    }
    const booking = await bookingCollection.findOne({ _id: new ObjectId(id) });
    if (!booking || !booking.userId.equals(new ObjectId(user.id))) {
        return null;
    }
    return booking;
}
