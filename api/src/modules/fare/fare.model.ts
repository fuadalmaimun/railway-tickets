import type { ObjectId } from "mongodb";
import { db } from "../../config/db.ts";

export interface Route {
  _id: ObjectId;
  origin: string;
  destination: string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Fare {
  _id: ObjectId;
  routeId: ObjectId;
  amountMinor: number;
  currency: string;
  createdAt: Date;
  updatedAt: Date;
}

export const routeCollection = db.collection<Route>("routes");
export const fareCollection = db.collection<Fare>("fares");
