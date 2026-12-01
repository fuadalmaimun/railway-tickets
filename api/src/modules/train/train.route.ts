import { Router } from "express";
import getAllTrains from './train.controller.ts';

export const trainRouter = Router();

trainRouter.get('/', getAllTrains);