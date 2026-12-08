import "dotenv/config";
import cors from "cors";
import express from "express";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import tasksRouter from "./routes/tasks.js";

const app = express();
const PORT = process.env.PORT || 5000;

// Normalize comma-separated CLIENT_URL origins and strip trailing slashes
// so Vercel preview/production URLs match cleanly without CORS mismatches.
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow requests without an Origin header (curl, Postman, Render health checks)
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, "");
      if (allowedOrigins.includes(normalized)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
  })
);

app.use(express.json());

// Root route for quick browser verification on Render
app.get("/", (_req, res) => {
  res.json({
    service: "MERN StudyBoard API",
    status: "running",
    health: "/api/health",
  });
});

// Health endpoint showing live MongoDB Atlas status (great for deployment demos)
app.get("/api/health", (_req, res) => {
  const dbStates = ["disconnected", "connected", "connecting", "disconnecting"];
  const readyState = mongoose.connection.readyState;
  res.json({
    ok: readyState === 1,
    environment: process.env.NODE_ENV || "development",
    database: dbStates[readyState] || "unknown",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/tasks", tasksRouter);

// Centralized error handler
app.use((err, _req, res, _next) => {
  console.error(err.message);
  const status = err.message.startsWith("CORS blocked") ? 403 : 500;
  res.status(status).json({ error: err.message || "Internal server error" });
});

async function startServer() {
  try {
    await connectDB();
  } catch (err) {
    // Log clearly but still bind the port so /api/health reports the DB issue
    // instead of causing Render to crash-loop without diagnostics.
    console.error("Initial MongoDB Atlas connection failed:", err.message);
  }

  app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
    console.log(`Allowed CORS origins: ${allowedOrigins.join(", ")}`);
  });
}

startServer();
