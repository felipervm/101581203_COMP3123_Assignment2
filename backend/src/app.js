require("dotenv").config();
const express = require("express");
const helmet = require("helmet");
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const { uploadDir } = require("./middleware/upload");
const requestLogger = require("./middleware/requestLogger");
const { apiLimiter } = require("./middleware/rateLimiters");
const { notFound, errorHandler } = require("./middleware/errorHandler");
const userRoutes = require("./routes/userRoutes");
const employeeRoutes = require("./routes/employeeRoutes");

const app = express();
app.disable("x-powered-by");
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use((req, res, next) => {
  const origin = req.headers.origin;
  const allowed = (process.env.CORS_ORIGIN || process.env.FRONTEND_ORIGINS || "http://localhost:5173,http://localhost:8080")
    .split(",").map(value => value.trim());
  if (origin && allowed.includes(origin)) {
    res.header("Access-Control-Allow-Origin", origin);
    res.header("Vary", "Origin");
    res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
    res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  }
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: false, limit: "100kb" }));
app.use(requestLogger);
app.use(apiLimiter);
app.use("/uploads", express.static(uploadDir, { fallthrough: false, dotfiles: "deny", index: false }));

app.use(async (req, _res, next) => {
  try { await connectDB(); next(); } catch (error) { next(error); }
});

app.get("/", (_req, res) => res.status(200).json({ success: true, message: "COMP3123 Assignment II API", health: "/health" }));
app.get("/health", (_req, res) => {
  const states = ["disconnected","connected","connecting","disconnecting"];
  res.status(200).json({
    success: true, status: "ok",
    database: states[mongoose.connection.readyState] || "unknown",
    database_name: mongoose.connection.name,
    uptime_seconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString()
  });
});
app.use("/api/v1/user", userRoutes);
app.use("/api/v1/emp", employeeRoutes);
app.use(notFound);
app.use(errorHandler);
module.exports = app;
