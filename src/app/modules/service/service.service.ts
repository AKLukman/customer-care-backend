import status from "http-status";

import { Prisma } from "../../../generated/prisma/client.js";

import {
  ServicePricingType,
  ServiceWorkflow,
  ServiceStatus,
} from "../../../generated/prisma/enums.js";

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
  CreateServiceInput,
  UpdateServiceInput,
  GetServicesQuery,
} from "./service.validation.js";

interface PricingConfiguration {
  pricingType: ServicePricingType;
  basePrice: number | null;
  priceUnit: string | null;
}

const validatePricing = (configuration: PricingConfiguration): void => {
  const { pricingType, basePrice, priceUnit } = configuration;

  const requiresPrice =
    pricingType === ServicePricingType.FIXED ||
    pricingType === ServicePricingType.STARTING_FROM ||
    pricingType === ServicePricingType.PER_UNIT;

  if (requiresPrice && (basePrice === null || basePrice <= 0)) {
    throw new AppError(status.BAD_REQUEST, "A positive base price is required");
  }

  if (
    pricingType === ServicePricingType.FREE &&
    basePrice !== null &&
    basePrice !== 0
  ) {
    throw new AppError(
      status.BAD_REQUEST,
      "Free services cannot have a positive price",
    );
  }

  if (pricingType === ServicePricingType.QUOTE_REQUIRED && basePrice !== null) {
    throw new AppError(
      status.BAD_REQUEST,
      "Quote-based services cannot have a base price",
    );
  }

  if (pricingType === ServicePricingType.PER_UNIT && !priceUnit) {
    throw new AppError(status.BAD_REQUEST, "A price unit is required");
  }

  if (pricingType !== ServicePricingType.PER_UNIT && priceUnit !== null) {
    throw new AppError(
      status.BAD_REQUEST,
      "Price unit is only supported for per-unit pricing",
    );
  }
};

const validateCategory = async (
  tx: Prisma.TransactionClient,
  businessId: string,
  categoryId: string,
): Promise<void> => {
  const category = await tx.serviceCategory.findFirst({
    where: {
      id: categoryId,
      businessId,
      isActive: true,
      businessIndustry: {
        isActive: true,
        industry: {
          isActive: true,
        },
      },
    },
    select: {
      id: true,
    },
  });

  if (!category) {
    throw new AppError(status.NOT_FOUND, "Service category not found");
  }
};

const getServices = async (
  context: BusinessContext,
  query: GetServicesQuery,
) => {
  const { page, limit, categoryId, search } = query;

  const where: Prisma.ServiceWhereInput = {
    businessId: context.businessId,

    status: query.status ?? {
      not: ServiceStatus.ARCHIVED,
    },

    ...(categoryId && {
      categoryId,
    }),

    ...(search && {
      OR: [
        {
          name: {
            contains: search,
            mode: "insensitive",
          },
        },
        {
          description: {
            contains: search,
            mode: "insensitive",
          },
        },
      ],
    }),
  };

  const [services, total] = await prisma.$transaction(
    [
      prisma.service.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }, { id: "asc" }],
        include: {
          category: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      }),

      prisma.service.count({
        where,
      }),
    ],
    {
      isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
    },
  );

  return {
    data: services,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const getServiceById = async (context: BusinessContext, serviceId: string) => {
  const service = await prisma.service.findFirst({
    where: {
      id: serviceId,
      businessId: context.businessId,
    },
    include: {
      category: true,
    },
  });

  if (!service) {
    throw new AppError(status.NOT_FOUND, "Service not found");
  }

  return service;
};

const createService = async (
  context: BusinessContext,
  payload: CreateServiceInput,
  metadata: BusinessRequestMetadata,
) => {
  return withBusinessTransaction(
    context,
    BusinessPermission.MANAGE_SERVICES,
    async (tx) => {
      await validateCategory(tx, context.businessId, payload.categoryId);

      validatePricing({
        pricingType: payload.pricingType,
        basePrice: payload.basePrice ?? null,
        priceUnit: payload.priceUnit ?? null,
      });

      const settings = await tx.businessSettings.findUnique({
        where: {
          businessId: context.businessId,
        },
        select: {
          currency: true,
        },
      });

      if (!settings) {
        throw new AppError(status.CONFLICT, "Business settings are missing");
      }

      const service = await tx.service.create({
        data: {
          businessId: context.businessId,
          categoryId: payload.categoryId,
          name: payload.name,
          slug: generateSlug(payload.name),
          description: payload.description,
          workflow: payload.workflow,
          pricingType: payload.pricingType,
          basePrice: payload.basePrice,
          priceUnit: payload.priceUnit,
          durationMinutes: payload.durationMinutes,
          imageUrl: payload.imageUrl,
          sortOrder: payload.sortOrder,
          currency: settings.currency,
          status: ServiceStatus.DRAFT,
        },
      });

      await tx.auditLog.create({
        data: {
          businessId: context.businessId,
          userId: context.userId,
          action: "SERVICE.CREATED",
          entity: "Service",
          entityId: service.id,
          ipAddress: metadata.ipAddress,
          userAgent: metadata.userAgent,
        },
      });

      return service;
    },
  );
};

const updateService = async (
  context: BusinessContext,
  serviceId: string,
  payload: UpdateServiceInput,
  metadata: BusinessRequestMetadata,
) => {
  return withBusinessTransaction(
    context,
    BusinessPermission.MANAGE_SERVICES,
    async (tx) => {
      const existing = await tx.service.findFirst({
        where: {
          id: serviceId,
          businessId: context.businessId,
        },
      });

      if (!existing) {
        throw new AppError(status.NOT_FOUND, "Service not found");
      }

      if (existing.status !== ServiceStatus.DRAFT) {
        throw new AppError(
          status.CONFLICT,
          "Only draft services can be edited",
        );
      }

      const categoryId = payload.categoryId ?? existing.categoryId;

      await validateCategory(tx, context.businessId, categoryId);

      const pricingType = payload.pricingType ?? existing.pricingType;

      const basePrice =
        payload.basePrice !== undefined
          ? payload.basePrice
          : existing.basePrice;

      const priceUnit =
        payload.priceUnit !== undefined
          ? payload.priceUnit
          : existing.priceUnit;

      validatePricing({
        pricingType,
        basePrice,
        priceUnit,
      });

      const result = await tx.service.update({
        where: {
          id: existing.id,
        },
        data: {
          categoryId,
          name: payload.name,
          description: payload.description,
          workflow: payload.workflow,
          pricingType,
          basePrice,
          priceUnit,
          durationMinutes: payload.durationMinutes,
          imageUrl: payload.imageUrl,
          sortOrder: payload.sortOrder,
        },
      });

      await tx.auditLog.create({
        data: {
          businessId: context.businessId,
          userId: context.userId,
          action: "SERVICE.UPDATED",
          entity: "Service",
          entityId: existing.id,
          ipAddress: metadata.ipAddress,
          userAgent: metadata.userAgent,
        },
      });

      return result;
    },
  );
};

const activateService = async (
  context: BusinessContext,
  serviceId: string,
  metadata: BusinessRequestMetadata,
) => {
  return withBusinessTransaction(
    context,
    BusinessPermission.MANAGE_SERVICES,
    async (tx) => {
      const service = await tx.service.findFirst({
        where: {
          id: serviceId,
          businessId: context.businessId,
        },
      });

      if (!service) {
        throw new AppError(status.NOT_FOUND, "Service not found");
      }

      if (service.status !== ServiceStatus.DRAFT) {
        throw new AppError(
          status.CONFLICT,
          "Only draft services can be activated",
        );
      }

      await validateCategory(tx, context.businessId, service.categoryId);

      validatePricing(service);

      if (
        service.workflow === ServiceWorkflow.APPOINTMENT &&
        !service.durationMinutes
      ) {
        throw new AppError(
          status.BAD_REQUEST,
          "Appointment duration is required",
        );
      }

      const result = await tx.service.update({
        where: {
          id: service.id,
        },
        data: {
          status: ServiceStatus.ACTIVE,
        },
      });

      await tx.auditLog.create({
        data: {
          businessId: context.businessId,
          userId: context.userId,
          action: "SERVICE.ACTIVATED",
          entity: "Service",
          entityId: service.id,
          ipAddress: metadata.ipAddress,
          userAgent: metadata.userAgent,
        },
      });

      return result;
    },
  );
};

const archiveService = async (
  context: BusinessContext,
  serviceId: string,
  metadata: BusinessRequestMetadata,
) => {
  return withBusinessTransaction(
    context,
    BusinessPermission.MANAGE_SERVICES,
    async (tx) => {
      const service = await tx.service.findFirst({
        where: {
          id: serviceId,
          businessId: context.businessId,
        },
      });

      if (!service) {
        throw new AppError(status.NOT_FOUND, "Service not found");
      }

      if (service.status === ServiceStatus.ARCHIVED) {
        return service;
      }

      const result = await tx.service.update({
        where: {
          id: service.id,
        },
        data: {
          status: ServiceStatus.ARCHIVED,
        },
      });

      await tx.auditLog.create({
        data: {
          businessId: context.businessId,
          userId: context.userId,
          action: "SERVICE.ARCHIVED",
          entity: "Service",
          entityId: service.id,
          ipAddress: metadata.ipAddress,
          userAgent: metadata.userAgent,
        },
      });

      return result;
    },
  );
};

export const ServiceService = {
  getServices,
  getServiceById,
  createService,
  updateService,
  activateService,
  archiveService,
};
