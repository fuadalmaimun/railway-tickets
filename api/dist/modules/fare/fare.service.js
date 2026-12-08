import { ObjectId } from "mongodb";
import { db } from "../../config/db.js";
import { fareCollection, routeCollection, } from "./fare.model.js";
const trains = db.collection("trains");
export class FareNotSetError extends Error {
    constructor() {
        super("No fare is configured for this train's route.");
    }
}
export class DuplicateRouteError extends Error {
    constructor() {
        super("A route with this origin and destination already exists.");
    }
}
function isDuplicateKeyError(error) {
    return (typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === 11000);
}
export async function createRoute(input) {
    const now = new Date();
    const route = {
        _id: new ObjectId(),
        origin: input.origin,
        destination: input.destination,
        active: true,
        createdAt: now,
        updatedAt: now,
    };
    try {
        await routeCollection.insertOne(route);
    }
    catch (error) {
        if (isDuplicateKeyError(error)) {
            throw new DuplicateRouteError();
        }
        throw error;
    }
    return route;
}
export async function setFare(routeId, input) {
    if (!ObjectId.isValid(routeId)) {
        return null;
    }
    const id = new ObjectId(routeId);
    const route = await routeCollection.findOne({ _id: id }, { projection: { _id: 1 } });
    if (!route) {
        return null;
    }
    const now = new Date();
    await fareCollection.updateOne({ routeId: id }, {
        $set: {
            amountMinor: input.amountMinor,
            currency: input.currency,
            updatedAt: now,
        },
        $setOnInsert: {
            _id: new ObjectId(),
            routeId: id,
            createdAt: now,
        },
    }, { upsert: true });
    return fareCollection.findOne({ routeId: id });
}
/** Server-side fare lookup used when a booking is created. */
export async function findFareForTrain(trainId) {
    const train = await trains.findOne({ _id: trainId }, { projection: { route: 1 } });
    const origin = train?.route?.source?.trim();
    const destination = train?.route?.destination?.trim();
    if (!origin || !destination || origin === destination) {
        return null;
    }
    const route = await routeCollection.findOne({ origin, destination, active: true }, { projection: { _id: 1 } });
    if (!route) {
        return null;
    }
    return fareCollection.findOne({ routeId: route._id });
}
