const mongoose = require("mongoose");
const path = require("path");
const fs = require("fs");
const net = require("net");
const { spawn } = require("child_process");
const logger = require("./logger");

// Ensure .env is loaded regardless of current working directory
try {
    process.loadEnvFile(path.join(__dirname, "../.env"));
} catch (e) {
    try {
        process.loadEnvFile();
    } catch (e2) {}
}

/**
 * Checks if a TCP port is currently open and accepting connections
 */
const isPortOpen = (port = 27017, host = "127.0.0.1") => {
    return new Promise((resolve) => {
        const socket = new net.Socket();
        socket.setTimeout(800);
        socket.once("connect", () => {
            socket.destroy();
            resolve(true);
        });
        socket.once("timeout", () => {
            socket.destroy();
            resolve(false);
        });
        socket.once("error", () => {
            socket.destroy();
            resolve(false);
        });
        socket.connect(port, host);
    });
};

/**
 * Auto-starts local MongoDB server if installed and not yet running
 */
const ensureMongoServerRunning = async () => {
    const portOpen = await isPortOpen(27017, "127.0.0.1");
    if (portOpen) {
        return true;
    }

    console.log("🔍 Port 27017 is not responding. Checking for local MongoDB Community Server...");

    const candidatePaths = [
        "C:\\mongodb\\MongoDB\\Server\\7.0\\bin\\mongod.exe",
        "C:\\Program Files\\MongoDB\\Server\\7.0\\bin\\mongod.exe",
        "C:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe",
        "C:\\Program Files\\MongoDB\\Server\\6.0\\bin\\mongod.exe"
    ];

    let mongodExe = candidatePaths.find((p) => fs.existsSync(p));
    let dbPath = "C:\\mongodb\\data\\db";

    if (!mongodExe) {
        // Fallback: check if mongod is available on PATH
        mongodExe = "mongod";
    }

    if (!fs.existsSync(dbPath)) {
        try {
            fs.mkdirSync(dbPath, { recursive: true });
        } catch (err) {
            dbPath = path.join(process.cwd(), "data", "db");
            fs.mkdirSync(dbPath, { recursive: true });
        }
    }

    console.log(`⚡ [MongoDB Auto-Start] Launching mongod (${mongodExe}) with dbpath: ${dbPath}...`);

    try {
        const child = spawn(mongodExe, ["--dbpath", dbPath], {
            detached: true,
            stdio: "ignore",
            windowsHide: true
        });
        child.unref();

        // Wait up to 6 seconds for port 27017 to become ready
        for (let i = 0; i < 12; i++) {
            await new Promise((r) => setTimeout(r, 500));
            if (await isPortOpen(27017, "127.0.0.1")) {
                console.log("✅ [MongoDB Auto-Start] Local MongoDB Server is active and listening on port 27017!");
                return true;
            }
        }
    } catch (err) {
        console.warn(`⚠️  Could not auto-start mongod: ${err.message}`);
    }

    return false;
};

// Database connection lifecycle and connection string management
const connectDB = async () => {
    const uri =
        process.env.MONGODB_URI ||
        process.env.MONGO_URI ||
        "mongodb://127.0.0.1:27017/localbizconnect";

    const connectionUri =
        uri === "your_mongodb_connection_string" || !uri.trim()
            ? "mongodb://127.0.0.1:27017/localbizconnect"
            : uri.trim();

    // If attempting to connect to local MongoDB, ensure server process is running
    if (connectionUri.includes("127.0.0.1:27017") || connectionUri.includes("localhost:27017")) {
        await ensureMongoServerRunning();
    }

    try {
        logger.info("mongodb.connecting", { host: new URL(connectionUri).host, database: new URL(connectionUri).pathname.slice(1) });

        const conn = await mongoose.connect(connectionUri, {
            serverSelectionTimeoutMS: 5000 // fail fast if server not running
        });

        logger.info("mongodb.connected", { host: conn.connection.host, database: conn.connection.name });

        // Register lifecycle event listeners
        mongoose.connection.on("error", (err) => {
            logger.error("mongodb.error", { message: err.message });
        });

        mongoose.connection.on("disconnected", () => {
            logger.warn("mongodb.disconnected");
        });

        mongoose.connection.on("reconnected", () => {
            logger.info("mongodb.reconnected");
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
        logger.error("mongodb.connection_failed", { message: error.message });
        logger.info("mongodb.help", { instruction: "If MongoDB is not running, run start-mongo.bat" });
        if (process.env.NODE_ENV === "production") {
            throw new Error("MongoDB connection is required in production");
        }
        return null;
    }
};

module.exports = connectDB;
