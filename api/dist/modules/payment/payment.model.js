import { ObjectId } from "mongodb";
import { db } from "../../config/db.js";
export const paymentCollection = db.collection('payment');
