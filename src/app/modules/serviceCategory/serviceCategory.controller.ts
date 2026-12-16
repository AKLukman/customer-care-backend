import status from "http-status";

import catchAsync from "../../shared/catchAsync.js";
import sendResponse from "../../shared/sendResponse.js";

import { requireBusiness } from "../../shared/requireBusiness.js";

import { BusinessUtils } from "../business/business.utils.js";

import { ServiceCategoryService } from "./serviceCategory.service.js";

import type {
  CreateCategoryInput,
  UpdateCategoryInput,
} from "./serviceCategory.validation.js";

const getCategories = catchAsync(async (req, res) => {
  const result = await ServiceCategoryService.getCategories(
    requireBusiness(req),
  );

  sendResponse(res, {
    statusCode: status.OK,
    message: "Categories retrieved successfully",
    data: result,
  });
});

const createCategory = catchAsync(async (req, res) => {
  const result = await ServiceCategoryService.createCategory(
    requireBusiness(req),
    req.body as CreateCategoryInput,
    BusinessUtils.getRequestMetadata(req),
  );

  sendResponse(res, {
    statusCode: status.CREATED,
    message: "Category created successfully",
    data: result,
  });
});

const updateCategory = catchAsync(async (req, res) => {
  const { categoryId } = res.locals.validated.params as {
    categoryId: string;
  };

  const result = await ServiceCategoryService.updateCategory(
    requireBusiness(req),
    categoryId,
    req.body as UpdateCategoryInput,
    BusinessUtils.getRequestMetadata(req),
  );

  sendResponse(res, {
    statusCode: status.OK,
    message: "Category updated successfully",
    data: result,
  });
});

const archiveCategory = catchAsync(async (req, res) => {
  const { categoryId } = res.locals.validated.params as {
    categoryId: string;
  };

  await ServiceCategoryService.archiveCategory(
    requireBusiness(req),
    categoryId,
    BusinessUtils.getRequestMetadata(req),
  );

  sendResponse(res, {
    statusCode: status.OK,
    message: "Category archived successfully",
  });
});

export const ServiceCategoryController = {
  getCategories,
  createCategory,
  updateCategory,
  archiveCategory,
};
