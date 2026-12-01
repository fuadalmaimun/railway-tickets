import app from "./app.ts";
import { connectToMongoDB } from "./config/db.ts";

const startServer = async () => {
  await connectToMongoDB();

  app.listen(5000, () => {
    console.log("Server running on port 5000");
  });
};

startServer();