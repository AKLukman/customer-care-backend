import { Router } from "express";

import { authenticate } from "../../middleware/authenticate.js";

import { authorizeBusiness } from "../../middleware/authorizeBusiness.js";

import validateRequest from "../../middleware/validateRequest.js";

import { BusinessPermission } from "../business/business.permission.js";

import { ServiceCategoryController } from "./serviceCategory.controller.js";

import { ServiceCategoryValidation } from "./serviceCategory.validation.js";

const router = Router({
  mergeParams: true,
});

router.use(authenticate);

router.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

router.get(
  "/",
  validateRequest({
    params: ServiceCategoryValidation.businessParamsSchema,
  }),
  authorizeBusiness(BusinessPermission.VIEW_SERVICES),
  ServiceCategoryController.getCategories,
);

router.post(
  "/",
  validateRequest({
    params: ServiceCategoryValidation.businessParamsSchema,
    body: ServiceCategoryValidation.createCategorySchema,
  }),
  authorizeBusiness(BusinessPermission.MANAGE_SERVICES),
  ServiceCategoryController.createCategory,
);

router.patch(
  "/:categoryId",
  validateRequest({
    params: ServiceCategoryValidation.categoryParamsSchema,
    body: ServiceCategoryValidation.updateCategorySchema,
  }),
  authorizeBusiness(BusinessPermission.MANAGE_SERVICES),
  ServiceCategoryController.updateCategory,
);

router.delete(
  "/:categoryId",
  validateRequest({
    params: ServiceCategoryValidation.categoryParamsSchema,
  }),
  authorizeBusiness(BusinessPermission.MANAGE_SERVICES),
  ServiceCategoryController.archiveCategory,
);

export const ServiceCategoryRoutes = router;
