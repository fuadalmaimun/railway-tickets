import { Router } from "express";
import paymentController, {
  browserCallbackHandler,
  ipnHandler,
} from "./payment.controller.ts";

export const paymentRouter = Router();

paymentRouter.get("/", paymentController.getAllPayments);

paymentRouter.post("/sslcommerz/ipn", ipnHandler);
paymentRouter.get("/sslcommerz/success", browserCallbackHandler);
paymentRouter.get("/sslcommerz/fail", browserCallbackHandler);
paymentRouter.get("/sslcommerz/cancel", browserCallbackHandler);
