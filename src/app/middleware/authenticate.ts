import type { RequestHandler } from "express";
import status from "http-status";

import { prisma } from "../lib/prisma.js";
import { TokenUtils } from "../lib/token.js";

import AppError from "../errors/AppError.js";
import catchAsync from "../shared/catchAsync.js";

export const authenticate: RequestHandler = catchAsync(
  async (req, _res, next) => {
    const authorization = req.get("authorization");

    if (!authorization) {
      throw new AppError(status.UNAUTHORIZED, "Authentication required");
    }

    const match = /^Bearer ([^\s]+)$/i.exec(authorization);

    const token = match?.[1];

    if (!token) {
      throw new AppError(status.UNAUTHORIZED, "Invalid authorization header");
    }

    let payload: ReturnType<typeof TokenUtils.verifyAccessToken>;

    try {
      payload = TokenUtils.verifyAccessToken(token);
    } catch {
      throw new AppError(
        status.UNAUTHORIZED,
        "Invalid or expired access token",
      );
    }

    const session = await prisma.refreshSession.findFirst({
      where: {
        id: payload.sessionId,
        userId: payload.sub,
        revokedAt: null,
        expiresAt: {
          gt: new Date(),
        },
        user: {
          isActive: true,
        },
      },
      select: {
        id: true,
        user: {
          select: {
            id: true,
            platformRole: true,
          },
        },
      },
    });

    if (!session) {
      throw new AppError(status.UNAUTHORIZED, "Session is no longer active");
    }

    req.user = {
      id: session.user.id,
      platformRole: session.user.platformRole,
      sessionId: session.id,
    };

    next();
  },
);
