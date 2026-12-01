import { ObjectId } from "mongodb";
import { trainCollection, type Train } from "./train.model.ts";



export const loadAllTrains = async (): Promise<Train[]> => {
    const cursor = trainCollection.find()
    return cursor.toArray()
};
