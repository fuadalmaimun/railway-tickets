import "dotenv/config";
import { MongoClient } from "mongodb";

const client = new MongoClient(process.env.MONGODB_URI as string);

async function main() {
  await client.connect();
  const db = client.db(process.env.MONGODB_DB ?? "railwayDB");
  const trains = db.collection("trains");

  await trains.createIndex({ code: 1 }, { unique: true, name: "code_unique" });
  await trains.createIndex({ createdBy: 1 }, { name: "createdBy" });
  await trains.createIndex({ operatorId: 1 }, { name: "operatorId" });

  console.log("Train indexes ensured.");
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => client.close());
