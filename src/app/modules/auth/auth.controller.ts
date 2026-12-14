import status from "http-status";

import AppError from "../../errors/AppError.js";

import catchAsync from "../../shared/catchAsync.js";
import sendResponse from "../../shared/sendResponse.js";

import { AuthService } from "./auth.service.js";
import { AuthUtils } from "./auth.utils.js";

import type { RegisterInput, LoginInput } from "./auth.validation.js";

const register = catchAsync(async (req, res) => {
  const payload: RegisterInput = req.body;

  const result = await AuthService.register(
    payload,
    AuthUtils.getSessionMetadata(req),
  );

  AuthUtils.setRefreshTokenCookie(
    res,
    result.refreshToken,
    result.refreshTokenExpiresAt,
  );

  sendResponse(res, {
    statusCode: status.CREATED,
    message: "Account created successfully",
    data: {
      user: result.user,
      accessToken: result.accessToken,
    },
  });
});

const login = catchAsync(async (req, res) => {
  const payload: LoginInput = req.body;

  const result = await AuthService.login(
    payload,
    AuthUtils.getSessionMetadata(req),
  );

  AuthUtils.setRefreshTokenCookie(
    res,
    result.refreshToken,
    result.refreshTokenExpiresAt,
  );

  sendResponse(res, {
    statusCode: status.OK,
    message: "Logged in successfully",
    data: {
      user: result.user,
      accessToken: result.accessToken,
    },
  });
});

const refresh = catchAsync(async (req, res) => {
  const refreshToken = AuthUtils.getRefreshToken(req);

  if (!refreshToken) {
    throw new AppError(status.UNAUTHORIZED, "Refresh token is required");
  }

  try {
    const result = await AuthService.refresh(
      refreshToken,
      AuthUtils.getSessionMetadata(req),
    );

    AuthUtils.setRefreshTokenCookie(
      res,
      result.refreshToken,
      result.refreshTokenExpiresAt,
    );

    sendResponse(res, {
      statusCode: status.OK,
      message: "Session refreshed successfully",
      data: {
        user: result.user,
        accessToken: result.accessToken,
      },
    });
  } catch (error) {
    if (error instanceof AppError && error.statusCode === status.UNAUTHORIZED) {
      AuthUtils.clearRefreshTokenCookie(res);
    }

    throw error;
  }
});

const logout = catchAsync(async (req, res) => {
  const refreshToken = AuthUtils.getRefreshToken(req);

  if (refreshToken) {
    await AuthService.logout(refreshToken);
  }

  AuthUtils.clearRefreshTokenCookie(res);

  sendResponse(res, {
    statusCode: status.OK,
    message: "Logged out successfully",
  });
});

const logoutAll = catchAsync(async (req, res) => {
  if (!req.user) {
    throw new AppError(status.UNAUTHORIZED, "Authentication required");
  }

  await AuthService.logoutAll(req.user.id);

  AuthUtils.clearRefreshTokenCookie(res);

  sendResponse(res, {
    statusCode: status.OK,
    message: "All sessions revoked successfully",
  });
});

const getMe = catchAsync(async (req, res) => {
  if (!req.user) {
    throw new AppError(status.UNAUTHORIZED, "Authentication required");
  }

  const user = await AuthService.getMe(req.user.id);

  sendResponse(res, {
    statusCode: status.OK,
    message: "User retrieved successfully",
    data: user,
  });
});

export const AuthController = {
  register,
  login,
  refresh,
  logout,
  logoutAll,
  getMe,
};
