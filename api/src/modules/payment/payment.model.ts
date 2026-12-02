
import { ObjectId } from "mongodb";
import { db } from "../../config/db.ts";

// Payment status
export type PaymentStatus =
  | "INITIATED"
  | "PAID"
  | "PAYMENT_FAILED";

// Approved payment provider
export type PaymentProvider = "sslcommerz";

// Payment document
export interface Payment {
  _id?: ObjectId;
  bookingId: ObjectId;
  provider: PaymentProvider;
  providerTxnId: string;
  amountMinor: number;
  currency: string;
  status: PaymentStatus;
  createdAt: Date;
  updatedAt: Date;
}

// Create payment input
export type CreatePaymentInput = Pick<
  Payment,
  | "bookingId"
  | "provider"
  | "providerTxnId"
  | "amountMinor"
  | "currency"
>;

export const paymentCollection = db.collection<Payment>('payment')