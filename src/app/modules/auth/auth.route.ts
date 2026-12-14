import { Router } from "express";

import { AuthController } from "./auth.controller.js";
import { AuthValidation } from "./auth.validation.js";

import validateRequest from "../../middleware/validateRequest.js";

import { authenticate } from "../../middleware/authenticate.js";

import { verifyOrigin } from "../../middleware/verifyOrigin.js";

import {
  registerRateLimiter,
  loginRateLimiter,
  refreshRateLimiter,
} from "../../middleware/rateLimiter.js";

const router = Router();

router.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

router.post(
  "/register",
  // verifyOrigin,
  registerRateLimiter,
  validateRequest({
    body: AuthValidation.registerSchema,
  }),
  AuthController.register,
);

router.post(
  "/login",
  // verifyOrigin,
  loginRateLimiter,
  validateRequest({
    body: AuthValidation.loginSchema,
  }),
  AuthController.login,
);

router.post(
  "/refresh",
  verifyOrigin,
  refreshRateLimiter,
  AuthController.refresh,
);

router.post("/logout", verifyOrigin, AuthController.logout);

router.post(
  "/logout-all",
  verifyOrigin,
  authenticate,
  AuthController.logoutAll,
);

router.get("/me", authenticate, AuthController.getMe);

export const AuthRoutes = router;
