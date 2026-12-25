import "dotenv/config";

import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import mongoose from "mongoose";

import { connectDB } from "./config/db.js";
import { verifyMailerConnection } from "./utils/mailer.js";

import authRoutes from "./routes/authRoutes.js";
import feedbackRoutes from "./routes/feedbackRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import adminOrderRoutes from "./routes/adminOrderRoutes.js";
import adminProductRoutes from "./routes/adminProductRoutes.js";

const app = express();

app.disable("x-powered-by");
app.set("trust proxy", 1);

const PORT = Number(process.env.PORT) || 5000;

const isProduction = process.env.NODE_ENV === "production";

const allowedOrigins = (
  process.env.CLIENT_URL ||
  (isProduction ? "" : "http://localhost:5173")
)
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);

if (!process.env.MONGODB_URI) {
  throw new Error("MONGODB_URI is missing.");
}

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET is missing.");
}

if (isProduction && allowedOrigins.length === 0) {
  throw new Error("CLIENT_URL must be configured in production.");
}

const corsOptions = {
  origin(origin, callback) {
    // Allow requests without an Origin header, such as health checks.
    if (!origin) {
      return callback(null, true);
    }

    const normalizedOrigin = origin.replace(/\/+$/, "");

    if (allowedOrigins.includes(normalizedOrigin)) {
      return callback(null, true);
    }

    const error = new Error(
      `Origin ${normalizedOrigin} is not allowed by CORS.`
    );

    error.status = 403;

    return callback(error);
  },

  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],

  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "Idempotency-Key",
  ],

  credentials: true,
};

app.use(helmet());

app.use(cors(corsOptions));

const globalApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

const credentialLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many login or registration attempts. Please try again in 15 minutes.",
  },
});

const passwordResetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many password reset requests. Please try again in 15 minutes.",
  },
});

app.use("/api", globalApiLimiter);

app.use(express.json({ limit: "1mb" }));

app.use(express.urlencoded({ extended: true }));

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    status: "ok",
    service: "sisterhood-api",
    timestamp: new Date().toISOString(),
  });
});

// Strict rate limit on auth mutations; /auth/me stays on globalApiLimiter
app.use("/api/auth/login", credentialLimiter);
app.use("/api/auth/register", credentialLimiter);
app.use("/api/auth/forgot-password", passwordResetLimiter);
app.use("/api/auth/reset-password", passwordResetLimiter);

// API routes
app.use("/api/auth", authRoutes);

app.use("/api/feedback", feedbackRoutes);

app.use("/api/products", productRoutes);

app.use("/api/orders", orderRoutes);

app.use("/api/admin", adminOrderRoutes);

app.use("/api/admin", adminProductRoutes);

// Unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found.",
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("Server error:", err);

  const statusCode = err.status || err.statusCode || 500;

  res.status(statusCode).json({
    success: false,
    message:
      statusCode >= 500
        ? "Internal server error."
        : err.message || "Request failed.",
  });
});

// Start server only after successful database connection.
async function startServer() {
  try {
    await connectDB();

    verifyMailerConnection()
      .then((verified) => {
        if (verified) {
          console.log("SMTP mailer verified and ready.");
        }
      })
      .catch((mailErr) => {
        console.warn(
          "SMTP mailer verification failed (reset emails may fail):",
          mailErr?.message || mailErr
        );
      });

    const server = app.listen(PORT, "0.0.0.0", () => {
      console.log(`Sisterhood API listening on port ${PORT}`);
    });

    const shutdown = (signal) => {
      console.log(`${signal} received. Shutting down...`);

      server.close(async () => {
        await mongoose.connection.close();

        process.exit(0);
      });
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
  } catch (error) {
    console.error("Failed to start Sisterhood API:", error.message);
    process.exit(1);
  }
}

startServer();

export default app;