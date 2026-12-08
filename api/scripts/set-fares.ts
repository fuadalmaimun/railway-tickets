import "dotenv/config";
import type { ObjectId } from "mongodb";

import { connectToMongoDB, db, disconnectFromMongodb } from "../src/config/db.ts";
import {
  fareCollection,
  routeCollection,
  type Route,
} from "../src/modules/fare/fare.model.ts";
import {
  createRoute,
  DuplicateRouteError,
  findFareForTrain,
  setFare,
} from "../src/modules/fare/fare.service.ts";
import {
  parseCreateRouteInput,
  parseSetFareInput,
} from "../src/modules/fare/fare.validation.ts";
// The web app already uses this station-code map to derive routes for trains
// created without stored route data. Import it instead of duplicating it.
import { resolveTrainRoute } from "../../web/lib/train-route.ts";

type TrainWithRoute = {
  _id: ObjectId;
  code: string;
  route?: {
    source?: string;
    destination?: string;
    stops?: string[];
  };
};

const trains = db.collection<TrainWithRoute>("trains");

// Approved single fare for every route that has no fare yet, in integer
// minor units. Routes that already have a fare keep their existing value
// (Chattogram 35000, Sylhet 32000, Rajshahi 33000).
const NEW_ROUTE_FARE_MINOR = 33000;
const CURRENCY = "BDT";

type PreparedFare = {
  code: string;
  trainId: ObjectId;
  origin: string;
  destination: string;
  amountMinor: number;
  currency: string;
  needsRouteOnTrain: boolean;
};

async function prepare() {
  const prepared: PreparedFare[] = [];
  const skipped: string[] = [];
  const allTrains = await trains
    .find({}, { projection: { code: 1, route: 1 } })
    .toArray();

  for (const train of allTrains) {
    const resolved = resolveTrainRoute(train);
    if (!resolved?.destination) {
      skipped.push(train.code);
      continue;
    }

    const route = parseCreateRouteInput({
      origin: resolved.source,
      destination: resolved.destination,
    });
    if (!route.ok) {
      throw new Error(`${train.code}: invalid route - ${route.message}`);
    }

    const existingRoute = await routeCollection.findOne({
      origin: route.value.origin,
      destination: route.value.destination,
    });
    const existingFare = existingRoute
      ? await fareCollection.findOne({ routeId: existingRoute._id })
      : null;

    const fare = parseSetFareInput({
      amountMinor: existingFare?.amountMinor ?? NEW_ROUTE_FARE_MINOR,
      currency: existingFare?.currency ?? CURRENCY,
    });
    if (!fare.ok) {
      throw new Error(`${train.code}: invalid fare - ${fare.message}`);
    }

    prepared.push({
      code: train.code,
      trainId: train._id,
      origin: route.value.origin,
      destination: route.value.destination,
      amountMinor: fare.value.amountMinor,
      currency: fare.value.currency,
      needsRouteOnTrain: !train.route?.source?.trim(),
    });
  }

  return { prepared, skipped };
}

async function findOrCreateRoute(item: PreparedFare): Promise<Route> {
  const existing = await routeCollection.findOne({
    origin: item.origin,
    destination: item.destination,
  });
  if (existing) {
    return existing;
  }

  try {
    return await createRoute({
      origin: item.origin,
      destination: item.destination,
    });
  } catch (error) {
    if (error instanceof DuplicateRouteError) {
      const raced = await routeCollection.findOne({
        origin: item.origin,
        destination: item.destination,
      });
      if (raced) return raced;
    }
    throw error;
  }
}

async function apply(item: PreparedFare): Promise<void> {
  const route = await findOrCreateRoute(item);
  const fare = await setFare(route._id.toString(), {
    amountMinor: item.amountMinor,
    currency: item.currency,
  });
  if (!fare) {
    throw new Error(`${item.code}: fare was not saved for route ${route._id}.`);
  }

  if (item.needsRouteOnTrain) {
    await trains.updateOne(
      { _id: item.trainId },
      {
        $set: {
          route: { source: item.origin, destination: item.destination },
        },
        $currentDate: { updatedAt: true },
      }
    );
  }

  const resolved = await findFareForTrain(item.trainId);
  if (
    !resolved ||
    resolved.routeId.toString() !== route._id.toString() ||
    resolved.amountMinor !== item.amountMinor ||
    resolved.currency !== item.currency
  ) {
    throw new Error(
      `${item.code}: booking-side fare lookup did not resolve the saved fare.`
    );
  }

  console.log(
    `${item.code}: ${item.origin} -> ${item.destination} = ${item.amountMinor} ${item.currency} (verified)`
  );
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  await connectToMongoDB();
  const { prepared, skipped } = await prepare();

  if (dryRun) {
    for (const item of prepared) {
      console.log(
        `[dry run] ${item.code}: ${item.origin} -> ${item.destination} = ${item.amountMinor} ${item.currency}${item.needsRouteOnTrain ? " (will add route to train)" : ""}`
      );
    }
    console.log(`[dry run] skipped (no destination): ${skipped.join(", ")}`);
    console.log("Dry run only; no data written.");
    return;
  }

  for (const item of prepared) {
    await apply(item);
  }
  console.log(
    `${prepared.length} trains configured and verified. Skipped: ${skipped.join(", ") || "none"}.`
  );
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => disconnectFromMongodb());
