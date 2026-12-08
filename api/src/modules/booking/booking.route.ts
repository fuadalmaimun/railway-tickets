import { Router } from "express";
import { requireAuth, requireRole } from "../../middleware/auth.ts";
import { createBookingHandler } from "./booking.controller.ts";

export const bookingRouter = Router();

bookingRouter.use(requireAuth, requireRole("passenger"));

bookingRouter.post("/", createBookingHandler);
