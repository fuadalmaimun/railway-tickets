import type { NextFunction, Request, Response } from "express";

import { loadOwnBooking } from "../booking/booking.service.ts";
import {
  initiatePayment,
  loadAllPayments,
  PaymentNotAvailableError,
  PaymentVerificationError,
  verifyAndProcess,
} from "./payment.service.ts";

function sendError(
  res: Response,
  status: number,
  code: string,
  message: string,
) {
  return res.status(status).json({ error: { code, message } });
}

function first(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value) && typeof value[0] === "string") return value[0];
  return "";
}

function webOrigin(): string {
  return (process.env.WEB_ORIGIN ?? "http://localhost:3000").replace(/\/$/, "");
}

const getAllPayments = async (_req: Request, res: Response) => {
  const payments = await loadAllPayments();
  res.send({ data: payments });
};

export function extractPaymentInitPayload(req: Pick<Request, "body">) {
  const body = (
    req.body && typeof req.body === "object" ? req.body : {}
  ) as Record<string, unknown>;

  return {
    trainId: typeof body.trainId === "string" ? body.trainId : null,
    origin: typeof body.origin === "string" ? body.origin : null,
    destination: typeof body.destination === "string" ? body.destination : null,
    seatIds: Array.isArray(body.seatIds) ? body.seatIds : [],
    selectedClass:
      typeof body.selectedClass === "string" ? body.selectedClass : null,
  };
}

export async function initiatePaymentHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const user = req.user;
  if (!user) {
    return sendError(res, 401, "UNAUTHENTICATED", "Sign in to continue.");
  }

  console.log("[payment:init] client payload:", extractPaymentInitPayload(req));

  try {
    const booking = await loadOwnBooking(first(req.params.id), user);
    if (!booking) {
      return sendError(res, 404, "NOT_FOUND", "Booking not found.");
    }

    const { payment, redirectUrl } = await initiatePayment(booking, user);
    return res.json({
      data: { paymentId: payment._id?.toHexString() ?? null, redirectUrl },
    });
  } catch (error) {
    if (error instanceof PaymentNotAvailableError) {
      return sendError(res, 409, "PAYMENT_NOT_AVAILABLE", error.message);
    }
    if (error instanceof PaymentVerificationError) {
      return sendError(res, 502, "PAYMENT_PROVIDER_ERROR", error.message);
    }
    return next(error);
  }
}

export async function ipnHandler(req: Request, res: Response) {
  const body = req.body as Record<string, unknown>;

  try {
    await verifyAndProcess({
      tranId: first(body.tran_id),
      valId: first(body.val_id),
      amount: body.amount,
      currency: body.currency,
    });
    return res.status(200).json({ received: true });
  } catch {
    return sendError(
      res,
      400,
      "PAYMENT_VERIFICATION_FAILED",
      "Payment could not be verified.",
    );
  }
}

export function extractCallbackParams(req: Pick<Request, "body" | "query">) {
  const query = (req.query ?? {}) as Record<string, unknown>;
  const body = (
    req.body && typeof req.body === "object" ? req.body : {}
  ) as Record<string, unknown>;

  return {
    tranId: first(body.tran_id) || first(query.tran_id),
    valId: first(body.val_id) || first(query.val_id),
    amount: first(body.amount) || query.amount,
    currency: first(body.currency) || query.currency,
  };
}

export async function browserCallbackHandler(req: Request, res: Response) {
  try {
    const result = await verifyAndProcess(extractCallbackParams(req));
    return res.redirect(
      303,
      `${webOrigin()}/payment/success?booking=${result.bookingId}&outcome=${encodeURIComponent(result.outcome)}`,
    );
  } catch {
    const reason = req.path.endsWith("/cancel") ? "cancelled" : "unverified";
    return res.redirect(303, `${webOrigin()}/payment/failure?reason=${reason}`);
  }
}

export default { getAllPayments };
