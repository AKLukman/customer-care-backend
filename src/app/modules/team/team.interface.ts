import type { BusinessRole } from "../../../generated/prisma/enums.js";

export type InvitableRole = Exclude<BusinessRole, "OWNER">;

export interface TeamRequestMetadata {
  ipAddress: string | null;
  userAgent: string | null;
}

export interface InvitationToken {
  token: string;
  tokenHash: string;
  expiresAt: Date;
}
