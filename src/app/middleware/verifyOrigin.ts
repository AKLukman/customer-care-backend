import type { RequestHandler } from "express";
import status from "http-status";

import { env } from "../../config/env.js";
import AppError from "../errors/AppError.js";

const allowedOrigin = new URL(env.FRONTEND_URL).origin;

export const verifyOrigin: RequestHandler = (req, _res, next) => {
  const origin = req.get("origin");

  if (origin !== allowedOrigin) {
    next(new AppError(status.FORBIDDEN, "Request origin is not allowed"));

    return;
  }

  next();
};
