import status from "http-status";

import { prisma } from "../../lib/prisma.js";
import AppError from "../../errors/AppError.js";

import { withBusinessTransaction } from "../../shared/withBusinessTransaction.js";

import { BusinessPermission } from "../business/business.permission.js";

import type {
  BusinessContext,
  BusinessRequestMetadata,
} from "../business/business.interface.js";

const getIndustries = async () => {
  return prisma.industry.findMany({
    where: {
      isActive: true,
    },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      icon: true,
    },
  });
};

const getBusinessIndustries = async (context: BusinessContext) => {
  return prisma.businessIndustry.findMany({
    where: {
      businessId: context.businessId,
      isActive: true,
    },
    include: {
      industry: true,
    },
    orderBy: {
      createdAt: "asc",
    },
  });
};

const assignIndustry = async (
  context: BusinessContext,
  industryId: string,
  metadata: BusinessRequestMetadata,
) => {
  return withBusinessTransaction(
    context,
    BusinessPermission.MANAGE_INDUSTRIES,
    async (tx) => {
      const industry = await tx.industry.findFirst({
        where: {
          id: industryId,
          isActive: true,
        },
      });

      if (!industry) {
        throw new AppError(status.NOT_FOUND, "Industry not found");
      }

      const existing = await tx.businessIndustry.findUnique({
        where: {
          businessId_industryId: {
            businessId: context.businessId,
            industryId,
          },
        },
      });

      if (existing?.isActive) {
        throw new AppError(status.CONFLICT, "Industry is already assigned");
      }

      const assignment = await tx.businessIndustry.upsert({
        where: {
          businessId_industryId: {
            businessId: context.businessId,
            industryId,
          },
        },
        update: {
          isActive: true,
        },
        create: {
          businessId: context.businessId,
          industryId,
        },
        include: {
          industry: true,
        },
      });

      await tx.auditLog.create({
        data: {
          businessId: context.businessId,
          userId: context.userId,
          action: "INDUSTRY.ASSIGNED",
          entity: "BusinessIndustry",
          entityId: assignment.id,
          metadata: {
            industryId,
          },
          ipAddress: metadata.ipAddress,
          userAgent: metadata.userAgent,
        },
      });

      return assignment;
    },
  );
};

const removeIndustry = async (
  context: BusinessContext,
  industryId: string,
  metadata: BusinessRequestMetadata,
) => {
  return withBusinessTransaction(
    context,
    BusinessPermission.MANAGE_INDUSTRIES,
    async (tx) => {
      const assignment = await tx.businessIndustry.findFirst({
        where: {
          businessId: context.businessId,
          industryId,
          isActive: true,
        },
      });

      if (!assignment) {
        throw new AppError(status.NOT_FOUND, "Business industry not found");
      }

      const activeCategories = await tx.serviceCategory.count({
        where: {
          businessId: context.businessId,
          businessIndustryId: assignment.id,
          isActive: true,
        },
      });

      if (activeCategories > 0) {
        throw new AppError(
          status.CONFLICT,
          "Archive the industry's categories before removing it",
        );
      }

      await tx.businessIndustry.update({
        where: {
          id: assignment.id,
        },
        data: {
          isActive: false,
        },
      });

      await tx.auditLog.create({
        data: {
          businessId: context.businessId,
          userId: context.userId,
          action: "INDUSTRY.REMOVED",
          entity: "BusinessIndustry",
          entityId: assignment.id,
          ipAddress: metadata.ipAddress,
          userAgent: metadata.userAgent,
        },
      });
    },
  );
};

export const IndustryService = {
  getIndustries,
  getBusinessIndustries,
  assignIndustry,
  removeIndustry,
};
