import { ObjectId } from "mongodb";
import { canAccessTrain } from "./train.access.js";
import { trainCollection } from "./train.model.js";
export async function trainCodeExists(code) {
    const existing = await trainCollection.findOne({ code }, { projection: { _id: 1 } });
    return existing !== null;
}
export async function createTrain(input, user) {
    const now = new Date();
    const userId = new ObjectId(user.id);
    const train = {
        _id: new ObjectId(),
        code: input.code,
        name: input.name,
        operatorId: user.role === "operator" ? userId : null,
        createdBy: userId,
        createdAt: now,
        updatedAt: now,
    };
    await trainCollection.insertOne(train);
    return train;
}
export async function loadTrainsForUser(user) {
    if (user.role === "admin") {
        return trainCollection.find({}).sort({ createdAt: -1 }).toArray();
    }
    if (!ObjectId.isValid(user.id)) {
        return [];
    }
    return trainCollection
        .find({ createdBy: new ObjectId(user.id) })
        .sort({ createdAt: -1 })
        .toArray();
}
export async function loadTrainForUser(id, user) {
    if (!ObjectId.isValid(id)) {
        return null;
    }
    const train = await trainCollection.findOne({ _id: new ObjectId(id) });
    if (!train) {
        return null;
    }
    return canAccessTrain(train, user) ? train : null;
}
export function isDuplicateKeyError(error) {
    return (typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === 11000);
}
