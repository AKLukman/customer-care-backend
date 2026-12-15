import { Router } from "express";

import { authenticate } from "../../middleware/authenticate.js";
import { authorizeBusiness } from "../../middleware/authorizeBusiness.js";
import validateRequest from "../../middleware/validateRequest.js";

import { BusinessController } from "./business.controller.js";
import { BusinessValidation } from "./business.validation.js";
import { BusinessPermission } from "./business.permission.js";

const router = Router();

router.use(authenticate);

router.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

// Create a business
router.post(
  "/",
  validateRequest({
    body: BusinessValidation.createBusinessSchema,
  }),
  BusinessController.createBusiness,
);

// Retrieve the authenticated user's businesses
router.get(
  "/",
  validateRequest({
    query: BusinessValidation.getBusinessesQuerySchema,
  }),
  BusinessController.getMyBusinesses,
);

// Retrieve a specific business
router.get(
  "/:businessId",
  validateRequest({
    params: BusinessValidation.businessParamsSchema,
  }),
  authorizeBusiness(BusinessPermission.VIEW_BUSINESS, {
    allowInactiveBusiness: true,
  }),
  BusinessController.getBusinessById,
);

// Update business information
router.patch(
  "/:businessId",
  validateRequest({
    params: BusinessValidation.businessParamsSchema,
    body: BusinessValidation.updateBusinessSchema,
  }),
  authorizeBusiness(BusinessPermission.UPDATE_BUSINESS),
  BusinessController.updateBusiness,
);

export const BusinessRoutes = router;
