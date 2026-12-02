import { MongoClient } from "mongodb"

function requireEnv(name: "MONGODB_URI" | "MONGODB_DB") {
  const value = process.env[name]

  if (!value) {
    throw new Error(`${name} is not set. Add it to web/.env.local.`)
  }

  return value
}

const uri = requireEnv("MONGODB_URI")
const dbName = requireEnv("MONGODB_DB")

const globalForMongo = globalThis as unknown as {
  mongoClient?: MongoClient
}

export const mongoClient =
  globalForMongo.mongoClient ??
  new MongoClient(uri, {
    serverSelectionTimeoutMS: 10_000,
  })

if (process.env.NODE_ENV !== "production") {
  globalForMongo.mongoClient = mongoClient
}

export const mongoDb = mongoClient.db(dbName)
