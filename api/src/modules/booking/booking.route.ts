import { Router } from "express";
import { requireAuth, requireRole } from "../../middleware/auth.ts";
import { initiatePaymentHandler } from "../payment/payment.controller.ts";
import {
  createBookingHandler,
  getBookingByIdHandler,
} from "./booking.controller.ts";

export const bookingRouter = Router();

bookingRouter.use(requireAuth, requireRole("passenger"));

bookingRouter.post("/", createBookingHandler);
bookingRouter.get("/:id", getBookingByIdHandler);
bookingRouter.post("/:id/payments", initiatePaymentHandler);
