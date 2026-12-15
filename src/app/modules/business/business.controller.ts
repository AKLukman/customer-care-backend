import status from "http-status";
import catchAsync from "../../shared/catchAsync.js";
import sendResponse from "../../shared/sendResponse.js";
import AppError from "../../errors/AppError.js";
import { BusinessService } from "./business.service.js";
import { BusinessUtils } from "./business.utils.js";
import type { UpdateBusinessInput } from "./business.validation.js";
import type {
  CreateBusinessInput,
  BusinessParams,
  GetBusinessesQuery,
} from "./business.validation.js";

const createBusiness = catchAsync(async (req, res) => {
  if (!req.user) {
    throw new AppError(status.UNAUTHORIZED, "Authentication required");
  }

  const payload = req.body as CreateBusinessInput;

  const result = await BusinessService.createBusiness(
    req.user.id,
    payload,
    BusinessUtils.getRequestMetadata(req),
  );

  sendResponse(res, {
    statusCode: status.CREATED,
    message: "Business created successfully",
    data: result,
  });
});

const getMyBusinesses = catchAsync(async (req, res) => {
  if (!req.user) {
    throw new AppError(status.UNAUTHORIZED, "Authentication required");
  }

  const query = res.locals.validated.query as GetBusinessesQuery;

  const result = await BusinessService.getMyBusinesses(req.user.id, query);

  sendResponse(res, {
    statusCode: status.OK,
    message: "Businesses retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

const getBusinessById = catchAsync(async (req, res) => {
  if (!req.user) {
    throw new AppError(status.UNAUTHORIZED, "Authentication required");
  }

  const { businessId } = res.locals.validated.params as BusinessParams;

  const result = await BusinessService.getBusinessById(req.user.id, businessId);

  sendResponse(res, {
    statusCode: status.OK,
    message: "Business retrieved successfully",
    data: result,
  });
});

const updateBusiness = catchAsync(async (req, res) => {
  if (!req.user) {
    throw new AppError(status.UNAUTHORIZED, "Authentication required");
  }

  if (!req.business) {
    throw new AppError(status.FORBIDDEN, "Business access is required");
  }

  const payload = req.body as UpdateBusinessInput;

  const result = await BusinessService.updateBusiness(
    req.business,
    payload,
    BusinessUtils.getRequestMetadata(req),
  );

  sendResponse(res, {
    statusCode: status.OK,
    message: "Business updated successfully",
    data: result,
  });
});

export const BusinessController = {
  createBusiness,
  getMyBusinesses,
  getBusinessById,
  updateBusiness,
};
