import { Router } from "express";
import paymentController, {
  browserCallbackHandler,
  ipnHandler,
} from "./payment.controller.ts";

export const paymentRouter = Router();

paymentRouter.get("/", paymentController.getAllPayments);

paymentRouter.post("/sslcommerz/ipn", ipnHandler);
paymentRouter
  .route("/sslcommerz/success")
  .get(browserCallbackHandler)
  .post(browserCallbackHandler);
paymentRouter
  .route("/sslcommerz/fail")
  .get(browserCallbackHandler)
  .post(browserCallbackHandler);
paymentRouter
  .route("/sslcommerz/cancel")
  .get(browserCallbackHandler)
  .post(browserCallbackHandler);
