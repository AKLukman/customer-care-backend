import status from "http-status";
import type { Request } from "express";

import catchAsync from "../../shared/catchAsync.js";
import sendResponse from "../../shared/sendResponse.js";
import AppError from "../../errors/AppError.js";

import { BusinessSettingsService } from "./businessSettings.service.js";

import type { UpdateSettingsInput } from "./businessSettings.validation.js";

import type { SettingsRequestMetadata } from "./businessSettings.interface.js";

const requireBusiness = (req: Request) => {
  if (!req.business) {
    throw new AppError(status.FORBIDDEN, "Business access is required");
  }

  return req.business;
};

const getRequestMetadata = (req: Request): SettingsRequestMetadata => ({
  ipAddress: req.ip ?? null,
  userAgent: req.get("user-agent")?.slice(0, 1000) ?? null,
});

// Retrieve business settings
const getSettings = catchAsync(async (req, res) => {
  const context = requireBusiness(req);

  const result = await BusinessSettingsService.getSettings(context);

  sendResponse(res, {
    statusCode: status.OK,
    message: "Business settings retrieved successfully",
    data: result,
  });
});

// Update business settings
const updateSettings = catchAsync(async (req, res) => {
  const context = requireBusiness(req);

  const payload = req.body as UpdateSettingsInput;

  const result = await BusinessSettingsService.updateSettings(
    context,
    payload,
    getRequestMetadata(req),
  );

  sendResponse(res, {
    statusCode: status.OK,
    message: "Business settings updated successfully",
    data: result,
  });
});

// Reset branding
const resetBranding = catchAsync(async (req, res) => {
  const context = requireBusiness(req);

  const result = await BusinessSettingsService.resetBranding(
    context,
    getRequestMetadata(req),
  );

  sendResponse(res, {
    statusCode: status.OK,
    message: "Business branding reset successfully",
    data: result,
  });
});

export const BusinessSettingsController = {
  getSettings,
  updateSettings,
  resetBranding,
};
