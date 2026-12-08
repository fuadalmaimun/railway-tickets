import app from "./app.js";
import { connectToMongoDB } from "./config/db.js";
const startServer = async () => {
    await connectToMongoDB();
    app.listen(5000, () => {
        console.log("Server running on port 5000");
    });
};
startServer();
