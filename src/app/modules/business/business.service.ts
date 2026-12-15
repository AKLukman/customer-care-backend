import status from "http-status";
import { Prisma } from "../../../generated/prisma/client.js";
import {
  BusinessRole,
  BusinessStatus,
} from "../../../generated/prisma/enums.js";
import { prisma } from "../../lib/prisma.js";
import AppError from "../../errors/AppError.js";
import { BusinessUtils } from "./business.utils.js";
import { BusinessPermission } from "./business.permission.js";
import type { UpdateBusinessInput } from "./business.validation.js";
import type { BusinessContext } from "./business.interface.js";

import type {
  CreateBusinessInput,
  GetBusinessesQuery,
} from "./business.validation.js";

import type { BusinessRequestMetadata } from "./business.interface.js";

// Business fields exposed through the API
const businessSelect = {
  id: true,
  name: true,
  slug: true,
  email: true,
  phone: true,
  website: true,
  description: true,
  status: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.BusinessSelect;

// Business settings exposed through the API
const settingsSelect = {
  id: true,
  logoUrl: true,
  primaryColor: true,
  secondaryColor: true,
  customDomain: true,
  currency: true,
  timezone: true,
  country: true,
  locale: true,
} satisfies Prisma.BusinessSettingsSelect;

// Membership fields exposed through the API
const membershipSelect = {
  id: true,
  role: true,
  isActive: true,
} satisfies Prisma.MembershipSelect;

// Check whether a slug is already in use
const isSlugConflict = (error: unknown): boolean => {
  if (
    !(error instanceof Prisma.PrismaClientKnownRequestError) ||
    error.code !== "P2002"
  ) {
    return false;
  }

  const target = error.meta?.target;

  return (
    (Array.isArray(target) && target.includes("slug")) ||
    (typeof target === "string" && target.includes("slug"))
  );
};

// Create a business and its related records
const createBusiness = async (
  userId: string,
  payload: CreateBusinessInput,
  metadata: BusinessRequestMetadata,
) => {
  const baseSlug = payload.slug ?? BusinessUtils.generateSlug(payload.name);

  const maxAttempts = payload.slug ? 1 : 5;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const slug =
      attempt === 0
        ? baseSlug
        : `${baseSlug}-${BusinessUtils.generateUniqueSuffix()}`;

    try {
      return await prisma.$transaction(async (tx) => {
        const user = await tx.user.findFirst({
          where: {
            id: userId,
            isActive: true,
          },
          select: {
            id: true,
          },
        });

        if (!user) {
          throw new AppError(status.UNAUTHORIZED, "Account is unavailable");
        }

        // Create the business
        const business = await tx.business.create({
          data: {
            name: payload.name,
            slug,
            email: payload.email,
            phone: payload.phone,
            website: payload.website,
            description: payload.description,
            status: BusinessStatus.ACTIVE,
          },
          select: businessSelect,
        });

        // Assign the creator as the business owner
        const membership = await tx.membership.create({
          data: {
            userId,
            businessId: business.id,
            role: BusinessRole.OWNER,
            isActive: true,
          },
          select: membershipSelect,
        });

        // Create default business settings
        const settings = await tx.businessSettings.create({
          data: {
            businessId: business.id,
          },
          select: settingsSelect,
        });

        // Record the business creation event
        await tx.auditLog.create({
          data: {
            userId,
            businessId: business.id,
            action: "BUSINESS.CREATED",
            entity: "Business",
            entityId: business.id,
            metadata: {
              name: business.name,
              slug: business.slug,
            },
            ipAddress: metadata.ipAddress,
            userAgent: metadata.userAgent,
          },
        });

        return {
          ...business,
          membership,
          settings,
        };
      });
    } catch (error) {
      if (!isSlugConflict(error)) {
        throw error;
      }

      if (payload.slug) {
        throw new AppError(status.CONFLICT, "Business slug is already in use");
      }

      if (attempt === maxAttempts - 1) {
        throw new AppError(
          status.CONFLICT,
          "Unable to generate a unique business slug",
        );
      }
    }
  }

  throw new AppError(status.INTERNAL_SERVER_ERROR, "Unable to create business");
};

// Retrieve all businesses belonging to the current user
const getMyBusinesses = async (userId: string, query: GetBusinessesQuery) => {
  const { page, limit } = query;
  const skip = (page - 1) * limit;

  const where: Prisma.MembershipWhereInput = {
    userId,
    isActive: true,
  };

  const [memberships, total] = await prisma.$transaction(
    [
      prisma.membership.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: {
          ...membershipSelect,
          business: {
            select: businessSelect,
          },
        },
      }),

      prisma.membership.count({
        where,
      }),
    ],
    {
      isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
    },
  );

  const businesses = memberships.map(({ business, ...membership }) => ({
    ...business,
    membership,
  }));

  return {
    data: businesses,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// Retrieve a business through the user's membership
const getBusinessById = async (userId: string, businessId: string) => {
  const membership = await prisma.membership.findFirst({
    where: {
      userId,
      businessId,
      isActive: true,
    },
    select: {
      ...membershipSelect,
      business: {
        select: {
          ...businessSelect,
          settings: {
            select: settingsSelect,
          },
        },
      },
    },
  });

  if (!membership) {
    throw new AppError(status.NOT_FOUND, "Business not found");
  }

  const { business, ...membershipDetails } = membership;

  return {
    ...business,
    membership: membershipDetails,
  };
};

const updateBusiness = async (
  context: BusinessContext,
  payload: UpdateBusinessInput,
  metadata: BusinessRequestMetadata,
) => {
  return prisma.$transaction(async (tx) => {
    // Lock the business record to coordinate tenant updates
    await tx.$queryRaw`
      SELECT id
      FROM businesses
      WHERE id = ${context.businessId}::uuid
      FOR UPDATE
    `;

    // Lock the membership before checking permissions
    await tx.$queryRaw`
      SELECT id
      FROM memberships
      WHERE id = ${context.membershipId}::uuid
      FOR UPDATE
    `;

    const membership = await tx.membership.findFirst({
      where: {
        id: context.membershipId,
        userId: context.userId,
        businessId: context.businessId,
        isActive: true,
        user: {
          isActive: true,
        },
      },
      select: {
        role: true,
        business: {
          select: businessSelect,
        },
      },
    });

    if (!membership) {
      throw new AppError(status.NOT_FOUND, "Business not found");
    }

    if (membership.business.status !== BusinessStatus.ACTIVE) {
      throw new AppError(status.FORBIDDEN, "Business is not active");
    }

    const allowedRoles: readonly BusinessRole[] =
      BusinessPermission.UPDATE_BUSINESS;

    if (!allowedRoles.includes(membership.role)) {
      throw new AppError(
        status.FORBIDDEN,
        "You do not have permission to update this business",
      );
    }

    const previousBusiness = membership.business;

    // Explicitly whitelist updateable fields
    const business = await tx.business.update({
      where: {
        id: context.businessId,
      },
      data: {
        name: payload.name,
        email: payload.email,
        phone: payload.phone,
        website: payload.website,
        description: payload.description,
      },
      select: businessSelect,
    });

    // Record which fields were changed
    const changedFields = (
      ["name", "email", "phone", "website", "description"] as const
    ).filter((field) => previousBusiness[field] !== business[field]);

    if (changedFields.length > 0) {
      await tx.auditLog.create({
        data: {
          userId: context.userId,
          businessId: context.businessId,
          action: "BUSINESS.UPDATED",
          entity: "Business",
          entityId: business.id,
          metadata: {
            changedFields,
          },
          ipAddress: metadata.ipAddress,
          userAgent: metadata.userAgent,
        },
      });
    }

    return business;
  });
};

export const BusinessService = {
  createBusiness,
  getMyBusinesses,
  getBusinessById,
  updateBusiness,
};
