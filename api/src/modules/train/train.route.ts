import { Router } from "express";
import { requireAuth, requireRole } from "../../middleware/auth.ts";
import {
  createTrainHandler,
  getAllTrains,
  getTrainById,
} from "./train.controller.ts";

export const trainRouter = Router();

trainRouter.use(requireAuth, requireRole("operator", "admin"));

trainRouter.get("/", getAllTrains);
trainRouter.get("/:id", getTrainById);
trainRouter.post("/", createTrainHandler);
