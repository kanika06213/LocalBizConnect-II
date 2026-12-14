const path = require("path");
const fs = require("fs");

// Load environment variables (.env) from backend/.env regardless of working directory
try {
    process.loadEnvFile(path.join(__dirname, ".env"));
} catch (error) {
    try {
        process.loadEnvFile();
    } catch (e2) {}
}

const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");
const logger = require("./config/logger");
const requestLogger = require("./middleware/requestLogger");
const apiRateLimit = require("./middleware/apiRateLimit");
require("./services/notificationService");

const app = express();
app.use(requestLogger);
app.use("/api", apiRateLimit);

// ── Enable CORS for frontend support ─────────────────────────
const allowedOrigins = [
    process.env.FRONTEND_URL || "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5000",
    "http://127.0.0.1:5000",
    "http://localhost:3000"
];
const productionOrigins = (process.env.FRONTEND_URLS || process.env.FRONTEND_URL || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

app.use(
    cors({
        origin: (origin, callback) => {
            // Allow requests with no origin (like mobile apps, curl, Postman)
            if (!origin || (process.env.NODE_ENV === "production"
                ? productionOrigins.includes(origin)
                : allowedOrigins.includes(origin) || process.env.NODE_ENV !== "production")) {
                return callback(null, true);
            }
            return callback(new Error("Origin is not allowed by CORS"));
        },
        credentials: true,
        methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization"]
    })
);

// ── Body parser ──────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Serve static file uploads ────────────────────────────────
const uploadsPath = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsPath)) {
    fs.mkdirSync(uploadsPath, { recursive: true });
}
app.use("/uploads", express.static(uploadsPath));

// ── API Routes ───────────────────────────────────────────────
const userRoutes = require("./routes/userRoutes");
const businessRoutes = require("./routes/businessRoutes");
const productRoutes = require("./routes/productRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const adminRoutes = require("./routes/adminRoutes");
const uploadRoutes = require("./routes/uploadRoutes");

app.use("/api/users", userRoutes);
app.use("/api/businesses", businessRoutes);
app.use("/api/products", productRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/upload", uploadRoutes);

// ── Health-check & Status route ──────────────────────────────
app.get("/api/health", (req, res) => {
    const mongoose = require("mongoose");
    const dbState = mongoose.connection.readyState;

    if (dbState === 1) {
        return res.status(200).json({
            status: "ok",
            database: "connected",
            databaseName: mongoose.connection.name,
            host: mongoose.connection.host,
            message: "LocalBizConnect Backend is running with MongoDB",
            timestamp: new Date().toISOString()
        });
    }

    res.status(200).json({
        status: "ok",
        database: "demo-memory",
        message: "Running with demo data fallback",
        mode: "in-memory-demo",
        timestamp: new Date().toISOString()
    });
});

// ── Serve Frontend (production build if exists, or fallback) ─
const distPath = path.join(__dirname, "../frontend/dist");
if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.use((req, res, next) => {
        if (req.method === "GET" && !req.originalUrl.startsWith("/api") && !req.originalUrl.startsWith("/uploads")) {
            return res.sendFile(path.join(distPath, "index.html"));
        }
        next();
    });
} else {
    const legacyPath = path.join(__dirname, "../frontend");
    app.use(express.static(legacyPath));
}

// ── 404 handler (unknown API routes) ─────────────────────────
app.use(notFound);

// ── Global error handler ─────────────────────────────────────
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

let server;

const startServer = async () => {
    // Connect to database before starting to listen
    await connectDB();

    if (process.env.NODE_ENV !== "test") {
        server = app.listen(PORT, () => {
            logger.info("application.started", { port: PORT, environment: process.env.NODE_ENV || "development" });
        });
    }
};

startServer().catch((error) => {
    logger.error("application.startup_failed", { message: error.message });
    process.exitCode = 1;
});

process.on("uncaughtException", (error) => {
    logger.error("process.uncaught_exception", { message: error.message, stack: error.stack });
    process.exit(1);
});

process.on("unhandledRejection", (reason) => {
    logger.error("process.unhandled_rejection", { message: reason instanceof Error ? reason.message : String(reason) });
});

for (const signal of ["SIGINT", "SIGTERM"]) {
    process.once(signal, () => logger.info("application.shutdown_requested", { signal }));
}

module.exports = { app, server };
