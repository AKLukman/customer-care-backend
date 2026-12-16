import { Router } from "express";

import { authenticate } from "../../middleware/authenticate.js";

import { authorizeBusiness } from "../../middleware/authorizeBusiness.js";

import validateRequest from "../../middleware/validateRequest.js";

import { BusinessPermission } from "../business/business.permission.js";

import { IndustryController } from "./industry.controller.js";

import { IndustryValidation } from "./industry.validation.js";

const industryRouter = Router();

industryRouter.get("/", authenticate, IndustryController.getIndustries);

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
    params: IndustryValidation.businessParamsSchema,
  }),
  authorizeBusiness(BusinessPermission.VIEW_INDUSTRIES),
  IndustryController.getBusinessIndustries,
);

router.post(
  "/",
  validateRequest({
    params: IndustryValidation.businessParamsSchema,
    body: IndustryValidation.assignIndustrySchema,
  }),
  authorizeBusiness(BusinessPermission.MANAGE_INDUSTRIES),
  IndustryController.assignIndustry,
);

router.delete(
  "/:industryId",
  validateRequest({
    params: IndustryValidation.industryParamsSchema,
  }),
  authorizeBusiness(BusinessPermission.MANAGE_INDUSTRIES),
  IndustryController.removeIndustry,
);

export const IndustryRoutes = industryRouter;
export const BusinessIndustryRoutes = router;
