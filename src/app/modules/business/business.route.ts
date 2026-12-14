import { Router } from "express";

import { authenticate } from "../../middleware/authenticate.js";
import validateRequest from "../../middleware/validateRequest.js";

import { BusinessController } from "./business.controller.js";
import { BusinessValidation } from "./business.validation.js";

const router = Router();

router.use(authenticate);

router.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

router.post(
  "/",
  validateRequest({
    body: BusinessValidation.createBusinessSchema,
  }),
  BusinessController.createBusiness,
);

router.get(
  "/",
  validateRequest({
    query: BusinessValidation.getBusinessesQuerySchema,
  }),
  BusinessController.getMyBusinesses,
);

router.get(
  "/:businessId",
  validateRequest({
    params: BusinessValidation.businessParamsSchema,
  }),
  BusinessController.getBusinessById,
);

export const BusinessRoutes = router;
