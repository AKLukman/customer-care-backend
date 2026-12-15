import type { RequestHandler } from "express";
import status from "http-status";
import { z } from "zod";

import { BusinessRole, BusinessStatus } from "../../generated/prisma/enums.js";

import { prisma } from "../lib/prisma.js";
import AppError from "../errors/AppError.js";
import catchAsync from "../shared/catchAsync.js";

import type { BusinessAuthorizationOptions } from "../modules/business/business.interface.js";

const businessIdSchema = z.uuid();

export const authorizeBusiness = (
  allowedRoles: readonly BusinessRole[],
  options: BusinessAuthorizationOptions = {},
): RequestHandler => {
  return catchAsync(async (req, _res, next) => {
    // Authentication must run first
    if (!req.user) {
      throw new AppError(status.UNAUTHORIZED, "Authentication required");
    }

    // Validate the tenant identifier
    const parsedBusinessId = businessIdSchema.safeParse(req.params.businessId);

    if (!parsedBusinessId.success) {
      throw new AppError(status.BAD_REQUEST, "Invalid business ID");
    }

    const businessId = parsedBusinessId.data;

    // Verify the user's active membership
    const membership = await prisma.membership.findUnique({
      where: {
        userId_businessId: {
          userId: req.user.id,
          businessId,
        },
      },
      select: {
        id: true,
        userId: true,
        businessId: true,
        role: true,
        isActive: true,

        user: {
          select: {
            isActive: true,
          },
        },

        business: {
          select: {
            id: true,
            status: true,
          },
        },
      },
    });

    // Hide businesses from non-members
    if (!membership || !membership.isActive || !membership.user.isActive) {
      throw new AppError(status.NOT_FOUND, "Business not found");
    }

    // Prevent operations on inactive businesses
    if (
      !options.allowInactiveBusiness &&
      membership.business.status !== BusinessStatus.ACTIVE
    ) {
      throw new AppError(status.FORBIDDEN, "Business is not active");
    }

    // Verify the membership role
    if (!allowedRoles.includes(membership.role)) {
      throw new AppError(
        status.FORBIDDEN,
        "You do not have permission to perform this action",
      );
    }

    // Attach trusted tenant context
    req.business = {
      businessId: membership.businessId,
      membershipId: membership.id,
      userId: membership.userId,
      role: membership.role,
      status: membership.business.status,
    };

    next();
  });
};
