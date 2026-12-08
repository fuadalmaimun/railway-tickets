import { MongoClient } from "mongodb";
import 'dotenv/config';
const client = new MongoClient(process.env.MONGODB_URI);
export const connectToMongoDB = async () => {
    try {
        await client.connect();
        console.log("MongoDB Connected Successfully");
        return client;
    }
    catch (err) {
        console.log(err);
    }
};
export const db = client.db(process.env.MONGODB_DB ?? "railwayDB");
export async function disconnectFromMongodb() {
    await client.close();
}
