import { Router } from "express";
import { trainRouter } from "../modules/train/train.route.ts";
import { availabilityRouter } from "../modules/availability/availability.route.ts";
import { paymentRouter } from "../modules/payment/payment.router.ts";
import { bookingRouter } from "../modules/booking/booking.route.ts";

const router = Router();
router.use("/trains", trainRouter);
router.use("/availability", availabilityRouter);
router.use("/payment", paymentRouter);
router.use("/bookings", bookingRouter);

export default router;
