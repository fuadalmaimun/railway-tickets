import type { Request, Response } from "express";
import { loadAllTrains } from "./train.service.ts";

const getAllTrains = async (req: Request, res: Response) => {
  const trains = await loadAllTrains();
  res.send({ data: trains });
};

export default getAllTrains;