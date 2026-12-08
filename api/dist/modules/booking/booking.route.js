import { Router } from "express";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { initiatePaymentHandler } from "../payment/payment.controller.js";
import { createBookingHandler, getBookingByIdHandler, } from "./booking.controller.js";
export const bookingRouter = Router();
bookingRouter.use(requireAuth, requireRole("passenger"));
bookingRouter.post("/", createBookingHandler);
bookingRouter.get("/:id", getBookingByIdHandler);
bookingRouter.post("/:id/payments", initiatePaymentHandler);
