import { Router } from "express";
import { trainRouter } from "../modules/train/train.route.ts";
import { availabilityRouter } from "../modules/availability/availability.route.ts";
import { paymentRouter } from "../modules/payment/payment.router.ts";
import { bookingRouter } from "../modules/booking/booking.route.ts";
import { routeAdminRouter } from "../modules/fare/fare.route.ts";

const router = Router();
router.use("/trains", trainRouter);
router.use("/availability", availabilityRouter);
router.use("/payments", paymentRouter);
router.use("/bookings", bookingRouter);
router.use("/routes", routeAdminRouter);

export default router;
