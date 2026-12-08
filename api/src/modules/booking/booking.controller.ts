import type { NextFunction, Request, Response } from "express";

import { createBooking } from "./booking.service.ts";
import { parseCreateBookingInput } from "./booking.validation.ts";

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
    return res.status(201).json({ data: booking });
  } catch (error) {
    return next(error);
  }
}
