import status from "http-status";

import { Prisma } from "../../../generated/prisma/client.js";

import {
  BusinessRole,
  BusinessStatus,
} from "../../../generated/prisma/enums.js";

import { prisma } from "../../lib/prisma.js";
import AppError from "../../errors/AppError.js";

import { BusinessPermission } from "../business/business.permission.js";

import type { BusinessContext } from "../business/business.interface.js";

import type { UpdateSettingsInput } from "./businessSettings.validation.js";

import type { SettingsRequestMetadata } from "./businessSettings.interface.js";

import { DEFAULT_BRANDING } from "./businessSettings.constant.js";

// Fields exposed through the settings API
const settingsSelect = {
  id: true,
  businessId: true,
  logoUrl: true,
  primaryColor: true,
  secondaryColor: true,
  customDomain: true,
  currency: true,
  timezone: true,
  country: true,
  locale: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.BusinessSettingsSelect;

// Lock business before modifying settings
const lockBusiness = async (
  tx: Prisma.TransactionClient,
  businessId: string,
): Promise<void> => {
  await tx.$queryRaw`
    SELECT id
    FROM businesses
    WHERE id = ${businessId}::uuid
    FOR UPDATE
  `;
};

// Recheck permissions inside write transactions
const verifyActor = async (
  tx: Prisma.TransactionClient,
  context: BusinessContext,
  allowedRoles: readonly BusinessRole[],
): Promise<void> => {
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
      "You do not have permission to manage settings",
    );
  }
};

// Retrieve business settings
const getSettings = async (context: BusinessContext) => {
  const settings = await prisma.businessSettings.findUnique({
    where: {
      businessId: context.businessId,
    },
    select: settingsSelect,
  });

  if (!settings) {
    throw new AppError(status.NOT_FOUND, "Business settings not found");
  }

  return settings;
};

// Shared transactional settings update
const applySettingsUpdate = async (
  context: BusinessContext,
  payload: UpdateSettingsInput,
  metadata: SettingsRequestMetadata,
  action: string,
  allowedRoles: readonly BusinessRole[],
) => {
  return prisma.$transaction(async (tx) => {
    await lockBusiness(tx, context.businessId);

    await verifyActor(tx, context, allowedRoles);

    const previousSettings = await tx.businessSettings.findUnique({
      where: {
        businessId: context.businessId,
      },
      select: settingsSelect,
    });

    if (!previousSettings) {
      throw new AppError(status.NOT_FOUND, "Business settings not found");
    }

    // Explicitly whitelist configurable fields
    const fields = [
      "logoUrl",
      "primaryColor",
      "secondaryColor",
      "currency",
      "timezone",
      "country",
      "locale",
    ] as const;

    const changedFields = fields.filter(
      (field) =>
        payload[field] !== undefined &&
        payload[field] !== previousSettings[field],
    );

    // Avoid unnecessary database writes
    if (changedFields.length === 0) {
      return previousSettings;
    }

    const settings = await tx.businessSettings.update({
      where: {
        businessId: context.businessId,
      },
      data: {
        logoUrl: payload.logoUrl,
        primaryColor: payload.primaryColor,
        secondaryColor: payload.secondaryColor,
        currency: payload.currency,
        timezone: payload.timezone,
        country: payload.country,
        locale: payload.locale,
      },
      select: settingsSelect,
    });

    await tx.auditLog.create({
      data: {
        businessId: context.businessId,
        userId: context.userId,
        action,
        entity: "BusinessSettings",
        entityId: settings.id,
        metadata: {
          changedFields,
        },
        ipAddress: metadata.ipAddress,
        userAgent: metadata.userAgent,
      },
    });

    return settings;
  });
};

// Update business settings
const updateSettings = async (
  context: BusinessContext,
  payload: UpdateSettingsInput,
  metadata: SettingsRequestMetadata,
) => {
  return applySettingsUpdate(
    context,
    payload,
    metadata,
    "BUSINESS.SETTINGS_UPDATED",
    BusinessPermission.MANAGE_SETTINGS,
  );
};

// Reset branding without changing regional settings
const resetBranding = async (
  context: BusinessContext,
  metadata: SettingsRequestMetadata,
) => {
  return applySettingsUpdate(
    context,
    {
      ...DEFAULT_BRANDING,
    },
    metadata,
    "BUSINESS.BRANDING_RESET",
    BusinessPermission.MANAGE_BRANDING,
  );
};

export const BusinessSettingsService = {
  getSettings,
  updateSettings,
  resetBranding,
};
