const mongoose = require("mongoose");

// Database connection lifecycle and connection string management
const connectDB = async () => {
    // Support MONGODB_URI, MONGO_URI, or local fallback
    const uri =
        process.env.MONGODB_URI ||
        process.env.MONGO_URI ||
        "mongodb://127.0.0.1:27017/localbizconnect";

    // If still set to a dummy placeholder, use the local development database
    const connectionUri =
        uri === "your_mongodb_connection_string" || !uri.trim()
            ? "mongodb://127.0.0.1:27017/localbizconnect"
            : uri.trim();

    try {
        console.log(`📡 Connecting to MongoDB at ${connectionUri.replace(/\/\/([^:]+):([^@]+)@/, "//$1:****@")}...`);

        const conn = await mongoose.connect(connectionUri, {
            serverSelectionTimeoutMS: 5000 // fail fast if server not running
        });

        console.log(`✅ [MongoDB Connected] Host: ${conn.connection.host}, Database: ${conn.connection.name}`);

        // Register lifecycle event listeners
        mongoose.connection.on("error", (err) => {
            console.error(`❌ [MongoDB Error] ${err.message}`);
        });

        mongoose.connection.on("disconnected", () => {
            console.warn("⚠️  [MongoDB Disconnected] Lost connection to database.");
        });

        mongoose.connection.on("reconnected", () => {
            console.log("🔄 [MongoDB Reconnected] Reconnected to database.");
        });

        // Graceful process shutdown handling
        const gracefulShutdown = async (signal) => {
            console.log(`\n🛑 Received ${signal}. Closing MongoDB connection gracefully...`);
            try {
                await mongoose.connection.close(false);
                console.log("🔒 MongoDB connection closed.");
                process.exit(0);
            } catch (err) {
                console.error("Error during graceful MongoDB shutdown:", err);
                process.exit(1);
            }
        };

        process.on("SIGINT", () => gracefulShutdown("SIGINT"));
        process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

        return conn;
    } catch (error) {
        console.error(`❌ [MongoDB Connection Failed] ${error.message}`);
        // If MongoDB server is offline, return null so controllers/server know DB state
        return null;
    }
};

module.exports = connectDB;
