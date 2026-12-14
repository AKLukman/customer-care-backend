import jwt from "jsonwebtoken";

import { randomBytes, createHash } from "node:crypto";

import { z } from "zod";

import { env } from "../../config/env.js";

import { PlatformRole } from "../../generated/prisma/enums.js";

import type { AccessTokenPayload } from "../modules/auth/auth.interface.js";

const JWT_ISSUER = "akl";
const JWT_AUDIENCE = "api";

const accessTokenSchema = z.object({
  sub: z.uuid(),
  role: z.enum(PlatformRole),
  sessionId: z.uuid(),
  exp: z.number(),
  iat: z.number(),
});

const generateAccessToken = (payload: AccessTokenPayload): string => {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    algorithm: "HS256",
    expiresIn: env.JWT_ACCESS_EXPIRES_IN,
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  });
};

const verifyAccessToken = (token: string): AccessTokenPayload => {
  const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET, {
    algorithms: ["HS256"],
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  });

  return accessTokenSchema.parse(decoded);
};

const generateRefreshToken = (): string => {
  return randomBytes(64).toString("hex");
};

const hashRefreshToken = (token: string): string => {
  return createHash("sha256").update(token).digest("hex");
};

const getRefreshTokenExpiry = (): Date => {
  return new Date(
    Date.now() + env.REFRESH_TOKEN_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
  );
};

export const TokenUtils = {
  generateAccessToken,
  verifyAccessToken,
  generateRefreshToken,
  hashRefreshToken,
  getRefreshTokenExpiry,
};
