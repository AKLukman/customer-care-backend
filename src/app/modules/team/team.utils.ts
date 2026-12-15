import { randomBytes, createHash } from "node:crypto";

import type { Request } from "express";

import { env } from "../../../config/env.js";

import type { InvitationToken, TeamRequestMetadata } from "./team.interface.js";

const hashInvitationToken = (token: string): string => {
  return createHash("sha256").update(token).digest("hex");
};

const generateInvitationToken = (): InvitationToken => {
  const token = randomBytes(32).toString("hex");

  const tokenHash = hashInvitationToken(token);

  const expiresAt = new Date(
    Date.now() + env.INVITATION_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
  );

  return {
    token,
    tokenHash,
    expiresAt,
  };
};

const generateInvitationLink = (token: string): string => {
  const url = new URL("/accept-invitation", env.FRONTEND_URL);

  // Keep the token out of normal HTTP URL logs
  url.hash = new URLSearchParams({
    token,
  }).toString();

  return url.toString();
};

const getRequestMetadata = (req: Request): TeamRequestMetadata => {
  return {
    ipAddress: req.ip ?? null,
    userAgent: req.get("user-agent")?.slice(0, 1000) ?? null,
  };
};

export const TeamUtils = {
  hashInvitationToken,
  generateInvitationToken,
  generateInvitationLink,
  getRequestMetadata,
};
