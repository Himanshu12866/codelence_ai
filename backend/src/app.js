import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";

import { env } from "./config/env.js";

import apiRoutes from "./routes/index.js";

import {
  errorHandler,
  notFoundHandler,
} from "./middleware/error.middleware.js";

import {
  globalLimiter,
} from "./middleware/rateLimit.middleware.js";

const app = express();

app.disable("x-powered-by");

// Render uses a reverse proxy.
// Verify this setting against the deployment topology.
if (env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

// Security middleware
app.use(helmet());

// CORS configuration
app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,

    methods: [
      "GET",
      "POST",
      "PUT",
      "PATCH",
      "DELETE",
      "OPTIONS",
    ],

    allowedHeaders: [
      "Content-Type",
      "Authorization",
    ],
  })
);

// Request parsing
app.use(express.json({ limit: "1mb" }));

app.use(
  express.urlencoded({
    extended: true,
    limit: "1mb",
  })
);

app.use(cookieParser());

// API rate limiting
app.use("/api", globalLimiter);

// Root endpoint
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to CodeLens AI API",
    version: "1.0.0",
  });
});

// API routes
app.use("/api/v1", apiRoutes);

// Error middleware
app.use(notFoundHandler);
app.use(errorHandler);

export default app;