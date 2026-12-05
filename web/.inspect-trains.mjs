import { MongoClient } from "mongodb"

const client = new MongoClient(process.env.MONGODB_URI)
await client.connect()
const db = client.db(process.env.MONGODB_DB)
const trains = await db
  .collection("trains")
  .find(
    {},
    {
      projection: {
        code: 1,
        name: 1,
        trainType: 1,
        route: 1,
        schedule: 1,
        facilities: 1,
      },
    }
  )
  .sort({ code: 1 })
  .toArray()

console.log(JSON.stringify(trains, null, 2))
await client.close()
