import type { ObjectId } from "mongodb";
import { db } from "../../config/db.ts";

export interface Train {
  _id: ObjectId;
  code: string;
  name: string;
  operatorId: ObjectId | null;
  /** The user who created the train. Operators can only access their own. */
  createdBy: ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export const trainCollection = db.collection<Train>("trains");
