import { createRoute, DuplicateRouteError, setFare, } from "./fare.service.js";
import { parseCreateRouteInput, parseSetFareInput, } from "./fare.validation.js";
function sendError(res, status, code, message) {
    return res.status(status).json({ error: { code, message } });
}
function first(value) {
    if (typeof value === "string")
        return value;
    if (Array.isArray(value) && typeof value[0] === "string")
        return value[0];
    return "";
}
export async function createRouteHandler(req, res) {
    const parsed = parseCreateRouteInput(req.body);
    if (!parsed.ok) {
        return sendError(res, 400, "VALIDATION_ERROR", parsed.message);
    }
    try {
        const route = await createRoute(parsed.value);
        return res.status(201).json({ data: route });
    }
    catch (error) {
        if (error instanceof DuplicateRouteError) {
            return sendError(res, 409, "DUPLICATE_ROUTE", error.message);
        }
        throw error;
    }
}
export async function setFareHandler(req, res) {
    const parsed = parseSetFareInput(req.body);
    if (!parsed.ok) {
        return sendError(res, 400, "VALIDATION_ERROR", parsed.message);
    }
    const fare = await setFare(first(req.params.id), parsed.value);
    if (!fare) {
        return sendError(res, 404, "NOT_FOUND", "Route not found.");
    }
    return res.json({ data: fare });
}
