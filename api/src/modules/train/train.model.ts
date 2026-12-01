import { ObjectId } from "mongodb";
import { db } from "../../config/db.ts";

export interface Train {
  _id: ObjectId;
  code: string;
  name: string;
  operatorId: ObjectId | null;
  trainType: string;
  description: string;

  route: {
    source: string;
    destination: string;
    stops: string[];
    distance: number;
  };

  schedule: {
    departureTime: string;
    arrivalTime: string;
    duration: string;
    runningDays: string[];
  };

  facilities: string[];

  seatClasses: {
    className: string;
    totalSeats: number;
    ticketPrice: number;
  }[];

  totalSeats: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export const trainCollection = db.collection<Train>("trains");
