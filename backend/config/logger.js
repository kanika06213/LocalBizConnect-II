const fs = require("fs");
const path = require("path");
const winston = require("winston");

const logsDirectory = path.join(__dirname, "../logs");
fs.mkdirSync(logsDirectory, { recursive: true });

const logger = winston.createLogger({
    level: process.env.LOG_LEVEL || (process.env.NODE_ENV === "production" ? "info" : "debug"),
    format: winston.format.combine(winston.format.timestamp(), winston.format.errors({ stack: true }), winston.format.json()),
    defaultMeta: { service: "localbizconnect-api" },
    transports: [
        new winston.transports.File({ filename: path.join(logsDirectory, "error.log"), level: "error" }),
        new winston.transports.File({ filename: path.join(logsDirectory, "combined.log") })
    ]
});

if (process.env.NODE_ENV !== "production") {
    logger.add(new winston.transports.Console({ format: winston.format.combine(winston.format.colorize(), winston.format.simple()) }));
}

module.exports = logger;
