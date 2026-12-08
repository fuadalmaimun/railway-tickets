import { ObjectId } from "mongodb";
import { createTrain, isDuplicateKeyError, loadTrainForUser, loadTrainsForUser, trainCodeExists, } from "./train.service.js";
import { parseCreateTrainInput } from "./train.validation.js";
function sendError(res, status, code, message) {
    return res.status(status).json({ error: { code, message } });
}
export async function getAllTrains(req, res) {
    const user = req.user;
    if (!user) {
        return sendError(res, 401, "UNAUTHENTICATED", "Sign in to continue.");
    }
    const trains = await loadTrainsForUser(user);
    return res.json({ data: trains });
}
export async function getTrainById(req, res) {
    const user = req.user;
    if (!user) {
        return sendError(res, 401, "UNAUTHENTICATED", "Sign in to continue.");
    }
    const trainId = req.params.id;
    if (typeof trainId !== "string" || !ObjectId.isValid(trainId)) {
        return sendError(res, 400, "INVALID_TRAIN_ID", "Invalid train id.");
    }
    const train = await loadTrainForUser(trainId, user);
    if (!train) {
        return sendError(res, 404, "TRAIN_NOT_FOUND", "Train not found.");
    }
    return res.json({ data: train });
}
export async function createTrainHandler(req, res, next) {
    const user = req.user;
    if (!user) {
        return sendError(res, 401, "UNAUTHENTICATED", "Sign in to continue.");
    }
    const parsed = parseCreateTrainInput(req.body);
    if (!parsed.ok) {
        return sendError(res, 400, "VALIDATION_ERROR", parsed.message);
    }
    try {
        if (await trainCodeExists(parsed.value.code)) {
            return sendError(res, 409, "DUPLICATE_REQUEST", "A train with this code already exists.");
        }
        const train = await createTrain(parsed.value, user);
        return res.status(201).json({ data: train });
    }
    catch (error) {
        if (isDuplicateKeyError(error)) {
            return sendError(res, 409, "DUPLICATE_REQUEST", "A train with this code already exists.");
        }
        return next(error);
    }
}
