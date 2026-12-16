import type { Request } from "express";
import status from "http-status";

import AppError from "../errors/AppError.js";

export const requireBusiness = (req: Request) => {
  if (!req.business) {
    throw new AppError(status.FORBIDDEN, "Business access is required");
  }

  return req.business;
};
