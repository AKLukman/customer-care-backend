import { Router } from "express";

import { authenticate } from "../../middleware/authenticate.js";

import { authorizeBusiness } from "../../middleware/authorizeBusiness.js";

import validateRequest from "../../middleware/validateRequest.js";

import { BusinessPermission } from "../business/business.permission.js";

import { BusinessSettingsController } from "./businessSettings.controller.js";

import { BusinessSettingsValidation } from "./businessSettings.validation.js";

const router = Router({
  mergeParams: true,
});

router.use(authenticate);

router.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

// Retrieve settings
router.get(
  "/",
  validateRequest({
    params: BusinessSettingsValidation.businessParamsSchema,
  }),
  authorizeBusiness(BusinessPermission.VIEW_SETTINGS, {
    allowInactiveBusiness: true,
  }),
  BusinessSettingsController.getSettings,
);

// Update settings
router.patch(
  "/",
  validateRequest({
    params: BusinessSettingsValidation.businessParamsSchema,

    body: BusinessSettingsValidation.updateSettingsSchema,
  }),
  authorizeBusiness(BusinessPermission.MANAGE_SETTINGS),
  BusinessSettingsController.updateSettings,
);

// Reset branding
router.post(
  "/reset-branding",
  validateRequest({
    params: BusinessSettingsValidation.businessParamsSchema,
  }),
  authorizeBusiness(BusinessPermission.MANAGE_BRANDING),
  BusinessSettingsController.resetBranding,
);

export const BusinessSettingsRoutes = router;
