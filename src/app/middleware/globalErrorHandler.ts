import type { ErrorRequestHandler } from "express";
import status from "http-status";
import { ZodError } from "zod";

import { Prisma } from "../../generated/prisma/client.js";

import AppError from "../errors/AppError.js";
import { env } from "../../config/env.js";
import { logger } from "../lib/logger.js";

interface ErrorDetail {
  path: string;
  message: string;
}

const globalErrorHandler: ErrorRequestHandler = (
  error: unknown,
  req,
  res,
  next,
) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  let statusCode: number = status.INTERNAL_SERVER_ERROR;
  let message = "Something went wrong";
  let errors: ErrorDetail[] = [];

  // Expected application errors
  if (error instanceof AppError) {
    statusCode = error.statusCode;
    message = error.message;
  }

  // Zod validation errors
  else if (error instanceof ZodError) {
    statusCode = status.BAD_REQUEST;
    message = "Validation failed";

    errors = error.issues.map((issue) => ({
      path: issue.path.map(String).join("."),
      message: issue.message,
    }));
  }

  // Prisma known request errors
  else if (error instanceof Prisma.PrismaClientKnownRequestError) {
    switch (error.code) {
      case "P2000":
        statusCode = status.BAD_REQUEST;
        message = "Provided value is too long";
        break;

      case "P2002":
        statusCode = status.CONFLICT;
        message = "A record with this value already exists";
        break;

      case "P2003":
        statusCode = status.CONFLICT;
        message = "Operation conflicts with a related record";
        break;

      case "P2024":
        statusCode = status.SERVICE_UNAVAILABLE;
        message = "Database is temporarily unavailable";
        break;

      case "P2025":
        statusCode = status.NOT_FOUND;
        message = "Requested record was not found";
        break;

      case "P2034":
        statusCode = status.CONFLICT;
        message = "Operation conflict. Please try again";
        break;

      default:
        statusCode = status.INTERNAL_SERVER_ERROR;
        message = "Database operation failed";
    }
  }

  // Prisma database initialisation errors
  else if (error instanceof Prisma.PrismaClientInitializationError) {
    statusCode = status.SERVICE_UNAVAILABLE;
    message = "Database is temporarily unavailable";
  }

  // Prisma query validation errors
  else if (error instanceof Prisma.PrismaClientValidationError) {
    statusCode = status.INTERNAL_SERVER_ERROR;
    message = "Database operation failed";
  }

  // Invalid JSON request body
  else if (
    error instanceof SyntaxError &&
    "status" in error &&
    error.status === 400 &&
    "type" in error &&
    error.type === "entity.parse.failed"
  ) {
    statusCode = status.BAD_REQUEST;
    message = "Invalid JSON request body";
  }

  // Request body exceeds the allowed size
  else if (
    error instanceof Error &&
    "type" in error &&
    error.type === "entity.too.large"
  ) {
    statusCode = status.REQUEST_ENTITY_TOO_LARGE;
    message = "Request body is too large";
  }

  // Unsupported request encoding or charset
  else if (
    error instanceof Error &&
    "type" in error &&
    (error.type === "encoding.unsupported" ||
      error.type === "charset.unsupported")
  ) {
    statusCode = status.UNSUPPORTED_MEDIA_TYPE;
    message = "Unsupported request encoding";
  }

  // Log server errors
  if (statusCode >= 500) {
    const requestLogger = req.log ?? logger;

    requestLogger.error(
      {
        err: error,
        method: req.method,
        path: req.path,
        statusCode,
      },
      "Request failed",
    );
  }

  res.status(statusCode).json({
    success: false,
    message,

    ...(errors.length > 0 && { errors }),

    ...(env.NODE_ENV === "development" &&
      error instanceof Error && {
        stack: error.stack,
      }),
  });
};

export default globalErrorHandler;
