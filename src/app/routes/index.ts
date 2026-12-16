import { Router } from "express";
import status from "http-status";

import sendResponse from "../shared/sendResponse.js";
import catchAsync from "../shared/catchAsync.js";
import AppError from "../errors/AppError.js";

import { prisma } from "../lib/prisma.js";
import { logger } from "../lib/logger.js";
import { AuthRoutes } from "../modules/auth/auth.route.js";
import { BusinessRoutes } from "../modules/business/business.route.js";
import { InvitationRoutes, TeamRoutes } from "../modules/team/team.route.js";
import { BusinessSettingsRoutes } from "../modules/businessSettings/businessSettings.route.js";
import {
  BusinessIndustryRoutes,
  IndustryRoutes,
} from "../modules/industry/industry.route.js";
import { ServiceCategoryRoutes } from "../modules/serviceCategory/serviceCategory.route.js";
import { ServiceRoutes } from "../modules/service/service.route.js";

const router = Router();

router.use("/auth", AuthRoutes);

router.use("/industries", IndustryRoutes);

router.use("/businesses/:businessId/team", TeamRoutes);

router.use("/businesses/:businessId/settings", BusinessSettingsRoutes);

router.use("/businesses/:businessId/industries", BusinessIndustryRoutes);

router.use("/businesses/:businessId/service-categories", ServiceCategoryRoutes);

router.use("/businesses/:businessId/services", ServiceRoutes);

router.use("/businesses", BusinessRoutes);

router.use("/invitations", InvitationRoutes);

router.get("/health", (_req, res) => {
  sendResponse(res, {
    statusCode: status.OK,
    message: "Server is running",
    data: {
      status: "healthy",
      timestamp: new Date().toISOString(),
    },
  });
});

router.get(
  "/ready",
  catchAsync(async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch (error) {
      logger.warn({ err: error }, "Database readiness check failed");

      throw new AppError(status.SERVICE_UNAVAILABLE, "Database is unavailable");
    }

    sendResponse(res, {
      statusCode: status.OK,
      message: "Application is ready",
      data: {
        status: "ready",
        database: "connected",
        timestamp: new Date().toISOString(),
      },
    });
  }),
);

export const IndexRoutes = router;
