import status from "http-status";

import catchAsync from "../../shared/catchAsync.js";
import sendResponse from "../../shared/sendResponse.js";

import { requireBusiness } from "../../shared/requireBusiness.js";

import { BusinessUtils } from "../business/business.utils.js";

import { ServiceService } from "./service.service.js";

import type {
  CreateServiceInput,
  UpdateServiceInput,
  GetServicesQuery,
} from "./service.validation.js";

const getServices = catchAsync(async (req, res) => {
  const result = await ServiceService.getServices(
    requireBusiness(req),
    res.locals.validated.query as GetServicesQuery,
  );

  sendResponse(res, {
    statusCode: status.OK,
    message: "Services retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

const getServiceById = catchAsync(async (req, res) => {
  const { serviceId } = res.locals.validated.params as {
    serviceId: string;
  };

  const result = await ServiceService.getServiceById(
    requireBusiness(req),
    serviceId,
  );

  sendResponse(res, {
    statusCode: status.OK,
    message: "Service retrieved successfully",
    data: result,
  });
});

const createService = catchAsync(async (req, res) => {
  const result = await ServiceService.createService(
    requireBusiness(req),
    req.body as CreateServiceInput,
    BusinessUtils.getRequestMetadata(req),
  );

  sendResponse(res, {
    statusCode: status.CREATED,
    message: "Service created successfully",
    data: result,
  });
});

const updateService = catchAsync(async (req, res) => {
  const { serviceId } = res.locals.validated.params as {
    serviceId: string;
  };

  const result = await ServiceService.updateService(
    requireBusiness(req),
    serviceId,
    req.body as UpdateServiceInput,
    BusinessUtils.getRequestMetadata(req),
  );

  sendResponse(res, {
    statusCode: status.OK,
    message: "Service updated successfully",
    data: result,
  });
});

const activateService = catchAsync(async (req, res) => {
  const { serviceId } = res.locals.validated.params as {
    serviceId: string;
  };

  const result = await ServiceService.activateService(
    requireBusiness(req),
    serviceId,
    BusinessUtils.getRequestMetadata(req),
  );

  sendResponse(res, {
    statusCode: status.OK,
    message: "Service activated successfully",
    data: result,
  });
});

const archiveService = catchAsync(async (req, res) => {
  const { serviceId } = res.locals.validated.params as {
    serviceId: string;
  };

  const result = await ServiceService.archiveService(
    requireBusiness(req),
    serviceId,
    BusinessUtils.getRequestMetadata(req),
  );

  sendResponse(res, {
    statusCode: status.OK,
    message: "Service archived successfully",
    data: result,
  });
});

export const ServiceController = {
  getServices,
  getServiceById,
  createService,
  updateService,
  activateService,
  archiveService,
};
