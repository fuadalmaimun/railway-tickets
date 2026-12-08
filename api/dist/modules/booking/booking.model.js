import { db } from "../../config/db.js";
/** Approved hold length from requirements.md #9; single source of truth. */
export const HOLD_MINUTES = 10;
export const bookingCollection = db.collection("bookings");
