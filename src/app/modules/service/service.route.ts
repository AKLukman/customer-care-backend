import { Router } from "express";

import { authenticate } from "../../middleware/authenticate.js";

import { authorizeBusiness } from "../../middleware/authorizeBusiness.js";

import validateRequest from "../../middleware/validateRequest.js";

import { BusinessPermission } from "../business/business.permission.js";

import { ServiceController } from "./service.controller.js";
import { ServiceValidation } from "./service.validation.js";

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
    params: ServiceValidation.businessParamsSchema,
    query: ServiceValidation.getServicesQuerySchema,
  }),
  authorizeBusiness(BusinessPermission.VIEW_SERVICES),
  ServiceController.getServices,
);

router.post(
  "/",
  validateRequest({
    params: ServiceValidation.businessParamsSchema,
    body: ServiceValidation.createServiceSchema,
  }),
  authorizeBusiness(BusinessPermission.MANAGE_SERVICES),
  ServiceController.createService,
);

router.get(
  "/:serviceId",
  validateRequest({
    params: ServiceValidation.serviceParamsSchema,
  }),
  authorizeBusiness(BusinessPermission.VIEW_SERVICES),
  ServiceController.getServiceById,
);

router.patch(
  "/:serviceId",
  validateRequest({
    params: ServiceValidation.serviceParamsSchema,
    body: ServiceValidation.updateServiceSchema,
  }),
  authorizeBusiness(BusinessPermission.MANAGE_SERVICES),
  ServiceController.updateService,
);

router.patch(
  "/:serviceId/activate",
  validateRequest({
    params: ServiceValidation.serviceParamsSchema,
  }),
  authorizeBusiness(BusinessPermission.MANAGE_SERVICES),
  ServiceController.activateService,
);

router.delete(
  "/:serviceId",
  validateRequest({
    params: ServiceValidation.serviceParamsSchema,
  }),
  authorizeBusiness(BusinessPermission.MANAGE_SERVICES),
  ServiceController.archiveService,
);

export const ServiceRoutes = router;
