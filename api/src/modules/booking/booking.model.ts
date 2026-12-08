import type { ObjectId } from "mongodb";
import { db } from "../../config/db.ts";

export type BookingStatus =
  | "PENDING_PAYMENT"
  | "CONFIRMED"
  | "EXPIRED"
  | "PAYMENT_FAILED"
  | "MANUAL_REVIEW";

/** Approved hold length from requirements.md #9; single source of truth. */
export const HOLD_MINUTES = 10;

export interface BookingSeat {
  seatNumber: number;
  passengerName: string;
  priceMinor: number;
}

export interface FareSnapshot {
  amountMinorPerSeat: number;
  currency: string;
}

export interface Booking {
  _id: ObjectId;
  userId: ObjectId;
  departureId: ObjectId;
  status: BookingStatus;
  seats: BookingSeat[];
  fareSnapshot: FareSnapshot;
  totalMinor: number;
  currency: string;
  expiresAt: Date;
  confirmationEmailSentAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export const bookingCollection = db.collection<Booking>("bookings");
