import type { PlatformRole } from "../../../generated/prisma/enums.js";

export interface AccessTokenPayload {
  sub: string;
  role: PlatformRole;
  sessionId: string;
}

export interface AuthenticatedUser {
  id: string;
  platformRole: PlatformRole;
  sessionId: string;
}

export interface SessionMetadata {
  ipAddress: string | null;
  userAgent: string | null;
}

export interface PublicUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  platformRole: PlatformRole;
  emailVerifiedAt: Date | null;
}

export interface AuthResult {
  user: PublicUser;
  accessToken: string;
  refreshToken: string;
  refreshTokenExpiresAt: Date;
}
