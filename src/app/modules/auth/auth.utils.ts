import type { Request, Response, CookieOptions } from "express";

import { env } from "../../../config/env.js";

import type { SessionMetadata } from "./auth.interface.js";

const REFRESH_COOKIE_NAME = "refreshToken";

const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/api/v1/auth",
};

const setRefreshTokenCookie = (
  res: Response,
  token: string,
  expiresAt: Date,
): void => {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    ...cookieOptions,
    expires: expiresAt,
  });
};

const clearRefreshTokenCookie = (res: Response): void => {
  res.clearCookie(REFRESH_COOKIE_NAME, cookieOptions);
};

const getRefreshToken = (req: Request): string | undefined => {
  const token: unknown = req.cookies?.[REFRESH_COOKIE_NAME];

  if (typeof token !== "string" || !/^[a-f0-9]{128}$/.test(token)) {
    return undefined;
  }

  return token;
};

const getSessionMetadata = (req: Request): SessionMetadata => {
  return {
    ipAddress: req.ip ?? null,

    userAgent: req.get("user-agent")?.slice(0, 1000) ?? null,
  };
};

export const AuthUtils = {
  setRefreshTokenCookie,
  clearRefreshTokenCookie,
  getRefreshToken,
  getSessionMetadata,
};
