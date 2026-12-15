import type {
  BusinessRole,
  BusinessStatus,
} from "../../../generated/prisma/enums.js";

export interface BusinessSummary {
  id: string;
  name: string;
  slug: string;
  email: string | null;
  phone: string | null;
  website: string | null;
  description: string | null;
  status: BusinessStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface BusinessMembership {
  id: string;
  role: BusinessRole;
  isActive: boolean;
}

export interface BusinessRequestMetadata {
  ipAddress: string | null;
  userAgent: string | null;
}

export interface BusinessContext {
  businessId: string;
  membershipId: string;
  userId: string;
  role: BusinessRole;
  status: BusinessStatus;
}

export interface BusinessAuthorizationOptions {
  allowInactiveBusiness?: boolean;
}
