import "dotenv/config";
import { MongoClient } from "mongodb";

const client = new MongoClient(process.env.MONGODB_URI as string);

async function main() {
  await client.connect();
  const db = client.db(process.env.MONGODB_DB ?? "railwayDB");
  const trains = db.collection("trains");
  const bookings = db.collection("bookings");
  const routes = db.collection("routes");
  const fares = db.collection("fares");
  const payments = db.collection("payments");

  await trains.createIndex({ code: 1 }, { unique: true, name: "code_unique" });
  await trains.createIndex({ createdBy: 1 }, { name: "createdBy" });
  await trains.createIndex({ operatorId: 1 }, { name: "operatorId" });

  await bookings.createIndex(
    { userId: 1, createdAt: -1 },
    { name: "userId_createdAt" }
  );
  await bookings.createIndex(
    { status: 1, expiresAt: 1 },
    { name: "status_expiresAt" }
  );
  await bookings.createIndex(
    { departureId: 1, status: 1 },
    { name: "departureId_status" }
  );

  await routes.createIndex(
    { origin: 1, destination: 1 },
    { unique: true, name: "origin_destination_unique" }
  );
  await fares.createIndex({ routeId: 1 }, { unique: true, name: "routeId_unique" });
  await payments.createIndex(
    { providerTxnId: 1 },
    { unique: true, name: "providerTxnId_unique" }
  );

  console.log("Catalog, booking and payment indexes ensured.");
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => client.close());
