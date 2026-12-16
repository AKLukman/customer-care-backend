import status from "http-status";

import type { Prisma } from "../../generated/prisma/client.js";

import { BusinessRole, BusinessStatus } from "../../generated/prisma/enums.js";

import { prisma } from "../lib/prisma.js";
import AppError from "../errors/AppError.js";

import type { BusinessContext } from "../modules/business/business.interface.js";

export const withBusinessTransaction = async <T>(
  context: BusinessContext,
  allowedRoles: readonly BusinessRole[],
  operation: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> => {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`
      SELECT id
      FROM businesses
      WHERE id = ${context.businessId}::uuid
      FOR UPDATE
    `;

    const membership = await tx.membership.findFirst({
      where: {
        id: context.membershipId,
        businessId: context.businessId,
        userId: context.userId,
        isActive: true,
        user: {
          isActive: true,
        },
      },
      select: {
        role: true,
        business: {
          select: {
            status: true,
          },
        },
      },
    });

    if (!membership) {
      throw new AppError(status.NOT_FOUND, "Business not found");
    }

    if (membership.business.status !== BusinessStatus.ACTIVE) {
      throw new AppError(status.FORBIDDEN, "Business is not active");
    }

    if (!allowedRoles.includes(membership.role)) {
      throw new AppError(
        status.FORBIDDEN,
        "You do not have permission to perform this action",
      );
    }

    return operation(tx);
  });
};
