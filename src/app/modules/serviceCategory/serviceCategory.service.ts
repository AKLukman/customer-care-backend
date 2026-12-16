import status from "http-status";

import { ServiceStatus } from "../../../generated/prisma/enums.js";

import { prisma } from "../../lib/prisma.js";
import AppError from "../../errors/AppError.js";

import { generateSlug } from "../../shared/generateSlug.js";

import { withBusinessTransaction } from "../../shared/withBusinessTransaction.js";

import { BusinessPermission } from "../business/business.permission.js";

import type {
  BusinessContext,
  BusinessRequestMetadata,
} from "../business/business.interface.js";

import type {
  CreateCategoryInput,
  UpdateCategoryInput,
} from "./serviceCategory.validation.js";

const getCategories = async (context: BusinessContext) => {
  return prisma.serviceCategory.findMany({
    where: {
      businessId: context.businessId,
      isActive: true,
    },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      businessIndustry: {
        include: {
          industry: true,
        },
      },
    },
  });
};

const createCategory = async (
  context: BusinessContext,
  payload: CreateCategoryInput,
  metadata: BusinessRequestMetadata,
) => {
  return withBusinessTransaction(
    context,
    BusinessPermission.MANAGE_SERVICES,
    async (tx) => {
      const assignment = await tx.businessIndustry.findFirst({
        where: {
          id: payload.businessIndustryId,
          businessId: context.businessId,
          isActive: true,
          industry: {
            isActive: true,
          },
        },
      });

      if (!assignment) {
        throw new AppError(status.NOT_FOUND, "Business industry not found");
      }

      const category = await tx.serviceCategory.create({
        data: {
          businessId: context.businessId,
          businessIndustryId: assignment.id,
          name: payload.name,
          slug: generateSlug(payload.name),
          description: payload.description,
          sortOrder: payload.sortOrder,
        },
      });

      await tx.auditLog.create({
        data: {
          businessId: context.businessId,
          userId: context.userId,
          action: "CATEGORY.CREATED",
          entity: "ServiceCategory",
          entityId: category.id,
          ipAddress: metadata.ipAddress,
          userAgent: metadata.userAgent,
        },
      });

      return category;
    },
  );
};

const updateCategory = async (
  context: BusinessContext,
  categoryId: string,
  payload: UpdateCategoryInput,
  metadata: BusinessRequestMetadata,
) => {
  return withBusinessTransaction(
    context,
    BusinessPermission.MANAGE_SERVICES,
    async (tx) => {
      const category = await tx.serviceCategory.findFirst({
        where: {
          id: categoryId,
          businessId: context.businessId,
          isActive: true,
        },
      });

      if (!category) {
        throw new AppError(status.NOT_FOUND, "Category not found");
      }

      const result = await tx.serviceCategory.update({
        where: {
          id: category.id,
        },
        data: {
          name: payload.name,
          description: payload.description,
          sortOrder: payload.sortOrder,
        },
      });

      await tx.auditLog.create({
        data: {
          businessId: context.businessId,
          userId: context.userId,
          action: "CATEGORY.UPDATED",
          entity: "ServiceCategory",
          entityId: category.id,
          ipAddress: metadata.ipAddress,
          userAgent: metadata.userAgent,
        },
      });

      return result;
    },
  );
};

const archiveCategory = async (
  context: BusinessContext,
  categoryId: string,
  metadata: BusinessRequestMetadata,
) => {
  return withBusinessTransaction(
    context,
    BusinessPermission.MANAGE_SERVICES,
    async (tx) => {
      const category = await tx.serviceCategory.findFirst({
        where: {
          id: categoryId,
          businessId: context.businessId,
          isActive: true,
        },
      });

      if (!category) {
        throw new AppError(status.NOT_FOUND, "Category not found");
      }

      const services = await tx.service.count({
        where: {
          businessId: context.businessId,
          categoryId,
          status: {
            not: ServiceStatus.ARCHIVED,
          },
        },
      });

      if (services > 0) {
        throw new AppError(
          status.CONFLICT,
          "Archive the category's services first",
        );
      }

      await tx.serviceCategory.update({
        where: {
          id: category.id,
        },
        data: {
          isActive: false,
        },
      });

      await tx.auditLog.create({
        data: {
          businessId: context.businessId,
          userId: context.userId,
          action: "CATEGORY.ARCHIVED",
          entity: "ServiceCategory",
          entityId: category.id,
          ipAddress: metadata.ipAddress,
          userAgent: metadata.userAgent,
        },
      });
    },
  );
};

export const ServiceCategoryService = {
  getCategories,
  createCategory,
  updateCategory,
  archiveCategory,
};
