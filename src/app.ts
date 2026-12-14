import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { pinoHttp } from "pino-http";

import { env } from "./config/env.js";
import { logger } from "./app/lib/logger.js";

import { IndexRoutes } from "./app/routes/index.js";

import { globalRateLimiter } from "./app/middleware/rateLimiter.js";

import globalErrorHandler from "./app/middleware/globalErrorHandler.js";
import notFound from "./app/middleware/notFound.js";

const app = express();

// Application settings
app.disable("x-powered-by");

// Request logging
app.use(pinoHttp({ logger }));

// Security headers
app.use(helmet());

// Cross-origin resource sharing
app.use(
  cors({
    origin: new URL(env.FRONTEND_URL).origin,
    credentials: true,
  }),
);

// Rate limiting
app.use("/api/v1", globalRateLimiter);

// Request parsers
app.use(express.json({ limit: "1mb" }));

app.use(
  express.urlencoded({
    extended: false,
    limit: "1mb",
  }),
);

app.use(cookieParser());

// Application routes
app.use("/api/v1", IndexRoutes);

// Unknown endpoints
app.use(notFound);

// Global error handling
app.use(globalErrorHandler);

export default app;
