import { ObjectId } from "mongodb";

import { bookingCollection, type Booking } from "../booking/booking.model.ts";
import { paymentCollection, type Payment } from "./payment.model.ts";
import { createProvider, isVerifiedSuccess, matchesMinorUnits } from "./sslcommerz.ts";

export class PaymentNotAvailableError extends Error {}
export class PaymentVerificationError extends Error {}

export async function loadAllPayments(): Promise<Payment[]> {
  return paymentCollection.find().toArray();
}

function callbackUrls(bookingId: string) {
  const web = (process.env.WEB_ORIGIN ?? "http://localhost:3000").replace(/\/$/, "");
  const api = (
    process.env.API_PUBLIC_URL ?? "http://localhost:5000/api/v1"
  ).replace(/\/$/, "");

  return {
    success_url: `${web}/payments/${bookingId}?payment=success`,
    fail_url: `${web}/payments/${bookingId}?payment=failed`,
    cancel_url: `${web}/payments/${bookingId}?payment=cancelled`,
    ipn_url: `${api}/payments/sslcommerz/ipn`,
  };
}

export async function initiatePayment(
  booking: Booking,
  user: { name: string; email: string }
): Promise<{ payment: Payment; redirectUrl: string }> {
  if (booking.status !== "PENDING_PAYMENT") {
    throw new PaymentNotAvailableError("This booking is not pending payment.");
  }
  if (booking.expiresAt.getTime() <= Date.now()) {
    throw new PaymentNotAvailableError("This booking's hold has expired.");
  }
  if (!booking.totalMinor || !booking.currency) {
    throw new PaymentNotAvailableError("This booking has no fare to pay.");
  }

  const now = new Date();
  const payment: Payment = {
    _id: new ObjectId(),
    bookingId: booking._id,
    provider: "sslcommerz",
    providerTxnId: `TXN-${booking._id.toHexString()}-${now.getTime()}`,
    amountMinor: booking.totalMinor,
    currency: booking.currency,
    status: "INITIATED",
    createdAt: now,
    updatedAt: now,
  };

  await paymentCollection.insertOne(payment);

  const response = await createProvider().init({
    total_amount: (booking.totalMinor / 100).toFixed(2),
    currency: booking.currency,
    tran_id: payment.providerTxnId,
    ...callbackUrls(booking._id.toHexString()),
    product_name: "Railway ticket",
    product_category: "Ticketing",
    product_profile: "general",
    shipping_method: "NO",
    cus_name: user.name || "Passenger",
    cus_email: user.email,
    cus_add1: "Dhaka",
    cus_city: "Dhaka",
    cus_country: "Bangladesh",
    cus_phone: "01700000000",
    ship_name: user.name || "Passenger",
    ship_add1: "Dhaka",
    ship_city: "Dhaka",
    ship_country: "Bangladesh",
  });

  const redirectUrl =
    typeof response.GatewayPageURL === "string"
      ? response.GatewayPageURL
      : null;

  if (!redirectUrl) {
    await paymentCollection.updateOne(
      { _id: payment._id, status: "INITIATED" },
      { $set: { status: "PAYMENT_FAILED", updatedAt: new Date() } }
    );
    throw new PaymentVerificationError(
      "The payment provider did not return a redirect URL."
    );
  }

  return { payment, redirectUrl };
}

export async function verifyAndProcess(input: {
  tranId: string;
  valId: string;
  amount: unknown;
  currency: unknown;
}): Promise<{ bookingId: string; outcome: string }> {
  const payment = await paymentCollection.findOne({
    providerTxnId: input.tranId,
  });

  if (!payment) {
    throw new PaymentVerificationError("Unknown payment transaction.");
  }

  if (payment.status === "PAID") {
    return { bookingId: payment.bookingId.toHexString(), outcome: "paid" };
  }

  const validation = await createProvider().validate({ val_id: input.valId });
  const verified =
    isVerifiedSuccess(validation) &&
    validation.tran_id === input.tranId &&
    matchesMinorUnits(input.amount, payment.amountMinor) &&
    typeof validation.currency === "string" &&
    validation.currency.toUpperCase() === payment.currency.toUpperCase() &&
    matchesMinorUnits(validation.amount, payment.amountMinor);

  const now = new Date();

  if (!verified) {
    await paymentCollection.updateOne(
      { _id: payment._id, status: { $ne: "PAID" } },
      { $set: { status: "PAYMENT_FAILED", updatedAt: now } }
    );
    await bookingCollection.updateOne(
      { _id: payment.bookingId, status: "PENDING_PAYMENT" },
      { $set: { status: "PAYMENT_FAILED", updatedAt: now } }
    );
    throw new PaymentVerificationError("Payment could not be verified.");
  }

  await paymentCollection.updateOne(
    { _id: payment._id, status: { $ne: "PAID" } },
    { $set: { status: "PAID", updatedAt: now } }
  );

  const booking = await bookingCollection.findOne({ _id: payment.bookingId });
  const stillHeld =
    booking?.status === "PENDING_PAYMENT" &&
    booking.expiresAt.getTime() > Date.now();

  await bookingCollection.updateOne(
    { _id: payment.bookingId, status: "PENDING_PAYMENT" },
    {
      $set: {
        status: stillHeld ? "CONFIRMED" : "MANUAL_REVIEW",
        updatedAt: now,
      },
    }
  );

  return {
    bookingId: payment.bookingId.toHexString(),
    outcome: stillHeld ? "confirmed" : "manual_review",
  };
}
