import type { RequestHandler } from "express";
import status from "http-status";

import type { PlatformRole } from "../../generated/prisma/enums.js";

import AppError from "../errors/AppError.js";

export const authorizePlatform = (
  ...allowedRoles: PlatformRole[]
): RequestHandler => {
  return (req, _res, next) => {
    if (!req.user) {
      next(new AppError(status.UNAUTHORIZED, "Authentication required"));
      return;
    }

    if (!allowedRoles.includes(req.user.platformRole)) {
      next(
        new AppError(
          status.FORBIDDEN,
          "You do not have permission to access this resource",
        ),
      );
      return;
    }

    next();
  };
};
