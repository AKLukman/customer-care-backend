import { BusinessRole } from "../../../generated/prisma/enums.js";

const { OWNER, MANAGER, STAFF } = BusinessRole;

export const BusinessPermission = {
  VIEW_BUSINESS: [OWNER, MANAGER, STAFF],

  UPDATE_BUSINESS: [OWNER, MANAGER],

  MANAGE_BRANDING: [OWNER, MANAGER],

  VIEW_TEAM: [OWNER, MANAGER],

  INVITE_STAFF: [OWNER, MANAGER],

  INVITE_MANAGER: [OWNER],

  MANAGE_TEAM: [OWNER],

  MANAGE_FORMS: [OWNER, MANAGER],

  MANAGE_PRICING: [OWNER, MANAGER],

  MANAGE_LEADS: [OWNER, MANAGER, STAFF],

  MANAGE_QUOTATIONS: [OWNER, MANAGER, STAFF],

  MANAGE_BOOKINGS: [OWNER, MANAGER, STAFF],

  MANAGE_BILLING: [OWNER],

  TRANSFER_OWNERSHIP: [OWNER],

  DEACTIVATE_BUSINESS: [OWNER],
  VIEW_SETTINGS: [OWNER, MANAGER, STAFF],
  MANAGE_SETTINGS: [OWNER, MANAGER],
} as const satisfies Record<string, readonly BusinessRole[]>;

export type BusinessPermissionKey = keyof typeof BusinessPermission;
