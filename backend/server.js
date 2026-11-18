// Load environment variables (.env) using Node.js native support
try {
    process.loadEnvFile();
} catch (error) {
    // .env file might be missing in production or handled via env vars
}

const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const connectDB = require("./config/db");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");

// Connect to MongoDB
connectDB();

const app = express();

// ── Enable CORS for frontend support ─────────────────────────
const allowedOrigins = [
    process.env.FRONTEND_URL || "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5000",
    "http://127.0.0.1:5000",
    "http://localhost:3000"
];

app.use(
    cors({
        origin: (origin, callback) => {
            // Allow requests with no origin (like mobile apps, curl, Postman)
            if (!origin || allowedOrigins.includes(origin) || process.env.NODE_ENV !== "production") {
                return callback(null, true);
            }
            return callback(null, true);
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
if (process.env.NODE_ENV !== "test") {
    server = app.listen(PORT, () => {
        console.log(`🚀 Server running on port ${PORT}`);
        console.log(`🔌 API accessible at http://localhost:${PORT}/api`);
    });
}

module.exports = { app, server };
