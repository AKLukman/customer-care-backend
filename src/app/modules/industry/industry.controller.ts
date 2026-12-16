import status from "http-status";

import catchAsync from "../../shared/catchAsync.js";
import sendResponse from "../../shared/sendResponse.js";

import { requireBusiness } from "../../shared/requireBusiness.js";

import { BusinessUtils } from "../business/business.utils.js";

import { IndustryService } from "./industry.service.js";

import type { AssignIndustryInput } from "./industry.validation.js";

const getIndustries = catchAsync(async (_req, res) => {
  const result = await IndustryService.getIndustries();

  sendResponse(res, {
    statusCode: status.OK,
    message: "Industries retrieved successfully",
    data: result,
  });
});

const getBusinessIndustries = catchAsync(async (req, res) => {
  const result = await IndustryService.getBusinessIndustries(
    requireBusiness(req),
  );

  sendResponse(res, {
    statusCode: status.OK,
    message: "Business industries retrieved successfully",
    data: result,
  });
});

const assignIndustry = catchAsync(async (req, res) => {
  const { industryId } = req.body as AssignIndustryInput;

  const result = await IndustryService.assignIndustry(
    requireBusiness(req),
    industryId,
    BusinessUtils.getRequestMetadata(req),
  );

  sendResponse(res, {
    statusCode: status.CREATED,
    message: "Industry assigned successfully",
    data: result,
  });
});

const removeIndustry = catchAsync(async (req, res) => {
  const { industryId } = res.locals.validated.params as {
    industryId: string;
  };

  await IndustryService.removeIndustry(
    requireBusiness(req),
    industryId,
    BusinessUtils.getRequestMetadata(req),
  );

  sendResponse(res, {
    statusCode: status.OK,
    message: "Industry removed successfully",
  });
});

export const IndustryController = {
  getIndustries,
  getBusinessIndustries,
  assignIndustry,
  removeIndustry,
};
