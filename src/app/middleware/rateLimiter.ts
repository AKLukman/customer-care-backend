import rateLimit from "express-rate-limit";
import status from "http-status";

import AppError from "../errors/AppError.js";

export const globalRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  limit: 300,

  standardHeaders: "draft-8",

  legacyHeaders: false,

  handler: (_req, _res, next) => {
    next(
      new AppError(
        status.TOO_MANY_REQUESTS,
        "Too many requests. Please try again later.",
      ),
    );
  },
});

export const registerRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,

  handler: (_req, _res, next) => {
    next(
      new AppError(status.TOO_MANY_REQUESTS, "Too many registration attempts"),
    );
  },
});

export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,

  handler: (_req, _res, next) => {
    next(
      new AppError(
        status.TOO_MANY_REQUESTS,
        "Too many login attempts. Try again later.",
      ),
    );
  },
});

export const refreshRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: "draft-8",
  legacyHeaders: false,

  handler: (_req, _res, next) => {
    next(
      new AppError(
        status.TOO_MANY_REQUESTS,
        "Too many session refresh requests",
      ),
    );
  },
});
