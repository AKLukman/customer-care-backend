import status from "http-status";
import { randomUUID } from "node:crypto";

import { Prisma } from "../../../generated/prisma/client.js";
import { PlatformRole } from "../../../generated/prisma/enums.js";

import { prisma } from "../../lib/prisma.js";
import { PasswordUtils } from "../../lib/password.js";
import { TokenUtils } from "../../lib/token.js";

import AppError from "../../errors/AppError.js";

import type {
  AuthResult,
  PublicUser,
  SessionMetadata,
} from "./auth.interface.js";

import type { RegisterInput, LoginInput } from "./auth.validation.js";

const publicUserSelect = {
  id: true,
  firstName: true,
  lastName: true,
  email: true,
  platformRole: true,
  emailVerifiedAt: true,
} satisfies Prisma.UserSelect;

const invalidCredentials = (): AppError =>
  new AppError(status.UNAUTHORIZED, "Invalid email or password");

const invalidSession = (): AppError =>
  new AppError(status.UNAUTHORIZED, "Invalid or expired session");

const lockUser = async (
  tx: Prisma.TransactionClient,
  userId: string,
): Promise<void> => {
  await tx.$queryRaw`
    SELECT id
    FROM users
    WHERE id = ${userId}::uuid
    FOR UPDATE
  `;
};

const createSession = async (
  tx: Prisma.TransactionClient,
  user: PublicUser,
  metadata: SessionMetadata,
  familyId: string = randomUUID(),
  expiresAt: Date = TokenUtils.getRefreshTokenExpiry(),
): Promise<AuthResult> => {
  const refreshToken = TokenUtils.generateRefreshToken();

  const tokenHash = TokenUtils.hashRefreshToken(refreshToken);

  const session = await tx.refreshSession.create({
    data: {
      userId: user.id,
      familyId,
      tokenHash,
      expiresAt,
      ipAddress: metadata.ipAddress,
      userAgent: metadata.userAgent,
    },
    select: {
      id: true,
    },
  });

  const accessToken = TokenUtils.generateAccessToken({
    sub: user.id,
    role: user.platformRole,
    sessionId: session.id,
  });

  return {
    user,
    accessToken,
    refreshToken,
    refreshTokenExpiresAt: expiresAt,
  };
};

// Register
const register = async (
  payload: RegisterInput,
  metadata: SessionMetadata,
): Promise<AuthResult> => {
  const existingUser = await prisma.user.findUnique({
    where: {
      email: payload.email,
    },
    select: {
      id: true,
    },
  });

  if (existingUser) {
    throw new AppError(
      status.CONFLICT,
      "An account with this email already exists",
    );
  }

  const passwordHash = await PasswordUtils.hashPassword(payload.password);

  try {
    return await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          firstName: payload.firstName,
          lastName: payload.lastName,
          email: payload.email,
          passwordHash,
          platformRole: PlatformRole.USER,
        },
        select: publicUserSelect,
      });

      return createSession(tx, user, metadata);
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new AppError(
        status.CONFLICT,
        "An account with this email already exists",
      );
    }

    throw error;
  }
};

// login
const login = async (
  payload: LoginInput,
  metadata: SessionMetadata,
): Promise<AuthResult> => {
  const user = await prisma.user.findUnique({
    where: {
      email: payload.email,
    },
    select: {
      id: true,
      passwordHash: true,
      isActive: true,
    },
  });

  if (!user || !user.isActive) {
    throw invalidCredentials();
  }

  const passwordMatches = await PasswordUtils.verifyPassword(
    user.passwordHash,
    payload.password,
  );

  if (!passwordMatches) {
    throw invalidCredentials();
  }

  return prisma.$transaction(async (tx) => {
    await lockUser(tx, user.id);

    const currentUser = await tx.user.findUnique({
      where: {
        id: user.id,
      },
      select: {
        ...publicUserSelect,
        isActive: true,
        passwordHash: true,
      },
    });

    if (
      !currentUser ||
      !currentUser.isActive ||
      currentUser.passwordHash !== user.passwordHash
    ) {
      throw invalidCredentials();
    }

    const {
      passwordHash: _passwordHash,
      isActive: _isActive,
      ...publicUser
    } = currentUser;

    return createSession(tx, publicUser, metadata);
  });
};

// Rotate an existing refresh token
const refresh = async (
  refreshToken: string,
  metadata: SessionMetadata,
): Promise<AuthResult> => {
  const tokenHash = TokenUtils.hashRefreshToken(refreshToken);

  const existingSession = await prisma.refreshSession.findUnique({
    where: {
      tokenHash,
    },
    select: {
      id: true,
      userId: true,
    },
  });

  if (!existingSession) {
    throw invalidSession();
  }

  const result = await prisma.$transaction(async (tx) => {
    await lockUser(tx, existingSession.userId);

    const session = await tx.refreshSession.findUnique({
      where: {
        id: existingSession.id,
      },
      select: {
        id: true,
        userId: true,
        familyId: true,
        expiresAt: true,
        revokedAt: true,

        user: {
          select: {
            ...publicUserSelect,
            isActive: true,
          },
        },
      },
    });

    if (!session) {
      return null;
    }

    const now = new Date();

    if (session.revokedAt) {
      await tx.refreshSession.updateMany({
        where: {
          familyId: session.familyId,
          userId: session.userId,
          revokedAt: null,
        },
        data: {
          revokedAt: now,
        },
      });

      await tx.auditLog.create({
        data: {
          userId: session.userId,
          action: "AUTH.TOKEN_REUSE",
          entity: "RefreshSession",
          entityId: session.id,
          ipAddress: metadata.ipAddress,
          userAgent: metadata.userAgent,
        },
      });

      return null;
    }

    // Check session expiry and account status
    if (session.expiresAt <= now || !session.user.isActive) {
      return null;
    }

    // Revoke the previous refresh session
    await tx.refreshSession.update({
      where: {
        id: session.id,
      },
      data: {
        revokedAt: now,
      },
      select: {
        id: true,
      },
    });

    const { isActive: _isActive, ...publicUser } = session.user;

    // Create a replacement session within the same family
    return createSession(
      tx,
      publicUser,
      metadata,
      session.familyId,
      session.expiresAt,
    );
  });

  // Throw outside the transaction so that
  // token reuse revocations are committed
  if (!result) {
    throw invalidSession();
  }

  return result;
};

// Revoke the current session family
const logout = async (refreshToken: string): Promise<void> => {
  const tokenHash = TokenUtils.hashRefreshToken(refreshToken);

  const session = await prisma.refreshSession.findUnique({
    where: {
      tokenHash,
    },
    select: {
      userId: true,
      familyId: true,
    },
  });

  if (!session) {
    return;
  }

  await prisma.$transaction(async (tx) => {
    await lockUser(tx, session.userId);

    await tx.refreshSession.updateMany({
      where: {
        userId: session.userId,
        familyId: session.familyId,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });
  });
};

// Revoke all sessions belonging to the user
const logoutAll = async (userId: string): Promise<void> => {
  await prisma.$transaction(async (tx) => {
    await lockUser(tx, userId);

    await tx.refreshSession.updateMany({
      where: {
        userId,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });
  });
};

// Retrieve the authenticated user
const getMe = async (userId: string): Promise<PublicUser> => {
  const user = await prisma.user.findFirst({
    where: {
      id: userId,
      isActive: true,
    },
    select: publicUserSelect,
  });

  if (!user) {
    throw new AppError(status.UNAUTHORIZED, "Account is unavailable");
  }

  return user;
};

export const AuthService = {
  register,
  login,
  refresh,
  logout,
  logoutAll,
  getMe,
};
