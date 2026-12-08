import { Router } from "express";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { createTrainHandler, getAllTrains, getTrainById, } from "./train.controller.js";
export const trainRouter = Router();
trainRouter.use(requireAuth, requireRole("operator", "admin"));
trainRouter.get("/", getAllTrains);
trainRouter.get("/:id", getTrainById);
trainRouter.post("/", createTrainHandler);
