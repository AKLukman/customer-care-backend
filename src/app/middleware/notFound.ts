import type { RequestHandler } from "express";
import status from "http-status";

import AppError from "../errors/AppError.js";

const notFound: RequestHandler = (_req, _res, next) => {
  next(new AppError(status.NOT_FOUND, "API endpoint not found"));
};

export default notFound;
