import { ObjectId } from "mongodb";
const allowedFields = new Set(["departureId", "seats"]);
const allowedSeatFields = new Set(["seatNumber", "passengerName"]);
const maxSeatNumber = 100;
const maxNameLength = 80;
function unknownFields(record, allowed) {
    return Object.keys(record).filter((field) => !allowed.has(field));
}
function parseSeat(value, index) {
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
        return { ok: false, message: `Seat ${index + 1} must be a JSON object.` };
    }
    const record = value;
    const extra = unknownFields(record, allowedSeatFields);
    if (extra.length > 0) {
        return {
            ok: false,
            message: `Seat ${index + 1} has unknown field(s): ${extra.join(", ")}.`,
        };
    }
    if (typeof record.seatNumber !== "number" ||
        !Number.isInteger(record.seatNumber) ||
        record.seatNumber < 1 ||
        record.seatNumber > maxSeatNumber) {
        return {
            ok: false,
            message: `Seat ${index + 1} number must be an integer between 1 and ${maxSeatNumber}.`,
        };
    }
    if (typeof record.passengerName !== "string") {
        return {
            ok: false,
            message: `Seat ${index + 1} passenger name is required.`,
        };
    }
    const passengerName = record.passengerName.trim();
    if (passengerName.length === 0) {
        return {
            ok: false,
            message: `Seat ${index + 1} passenger name is required.`,
        };
    }
    if (passengerName.length > maxNameLength) {
        return {
            ok: false,
            message: `Seat ${index + 1} passenger name must be ${maxNameLength} characters or fewer.`,
        };
    }
    return {
        ok: true,
        value: { seatNumber: record.seatNumber, passengerName },
    };
}
export function parseCreateBookingInput(body) {
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
        return { ok: false, message: "Request body must be a JSON object." };
    }
    const record = body;
    const extra = unknownFields(record, allowedFields);
    if (extra.length > 0) {
        return {
            ok: false,
            message: `Unknown field(s): ${extra.join(", ")}.`,
        };
    }
    if (typeof record.departureId !== "string" ||
        !ObjectId.isValid(record.departureId)) {
        return { ok: false, message: "A valid departureId is required." };
    }
    if (!Array.isArray(record.seats) || record.seats.length === 0) {
        return { ok: false, message: "At least one seat is required." };
    }
    const seats = [];
    const seenSeatNumbers = new Set();
    for (let index = 0; index < record.seats.length; index += 1) {
        const parsed = parseSeat(record.seats[index], index);
        if (!parsed.ok) {
            return parsed;
        }
        if (seenSeatNumbers.has(parsed.value.seatNumber)) {
            return {
                ok: false,
                message: `Seat ${parsed.value.seatNumber} appears more than once.`,
            };
        }
        seenSeatNumbers.add(parsed.value.seatNumber);
        seats.push(parsed.value);
    }
    return {
        ok: true,
        value: { departureId: record.departureId, seats },
    };
}
