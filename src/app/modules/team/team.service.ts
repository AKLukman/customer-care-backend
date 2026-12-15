import status from "http-status";

import { Prisma } from "../../../generated/prisma/client.js";

import {
  BusinessRole,
  BusinessStatus,
  InvitationStatus,
} from "../../../generated/prisma/enums.js";

import { env } from "../../../config/env.js";
import { prisma } from "../../lib/prisma.js";
import AppError from "../../errors/AppError.js";

import { BusinessPermission } from "../business/business.permission.js";

import type { BusinessContext } from "../business/business.interface.js";

import type {
  InviteMemberInput,
  UpdateMemberRoleInput,
  TeamPagination,
} from "./team.validation.js";

import type { TeamRequestMetadata } from "./team.interface.js";

import { TeamUtils } from "./team.utils.js";

// Safe membership fields
const memberSelect = {
  id: true,
  businessId: true,
  userId: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,

  user: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      isActive: true,
    },
  },
} satisfies Prisma.MembershipSelect;

// Safe invitation fields
const invitationSelect = {
  id: true,
  businessId: true,
  email: true,
  role: true,
  status: true,
  expiresAt: true,
  acceptedAt: true,
  createdAt: true,
  updatedAt: true,

  invitedBy: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
    },
  },
} satisfies Prisma.InvitationSelect;

const forbidden = (): AppError =>
  new AppError(
    status.FORBIDDEN,
    "You do not have permission to perform this action",
  );

// Serialize tenant management operations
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
) => {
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
      id: true,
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
    throw forbidden();
  }

  return membership;
};

// Retrieve business team members
const getTeamMembers = async (
  context: BusinessContext,
  query: TeamPagination,
) => {
  const { page, limit } = query;

  const where: Prisma.MembershipWhereInput = {
    businessId: context.businessId,
    isActive: true,
  };

  const [members, total] = await prisma.$transaction(
    [
      prisma.membership.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        select: memberSelect,
      }),

      prisma.membership.count({
        where,
      }),
    ],
    {
      isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
    },
  );

  return {
    data: members,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// Invite a new team member
const inviteMember = async (
  context: BusinessContext,
  payload: InviteMemberInput,
  metadata: TeamRequestMetadata,
) => {
  // Until email delivery is implemented,
  // invitation links are exposed only locally.
  if (env.NODE_ENV === "production") {
    throw new AppError(
      status.SERVICE_UNAVAILABLE,
      "Invitation delivery is not configured",
    );
  }

  const invitationToken = TeamUtils.generateInvitationToken();

  try {
    return await prisma.$transaction(async (tx) => {
      await lockBusiness(tx, context.businessId);

      const allowedRoles =
        payload.role === BusinessRole.MANAGER
          ? BusinessPermission.INVITE_MANAGER
          : BusinessPermission.INVITE_STAFF;

      await verifyActor(tx, context, allowedRoles);

      const existingMember = await tx.membership.findFirst({
        where: {
          businessId: context.businessId,
          isActive: true,
          user: {
            email: payload.email,
          },
        },
        select: {
          id: true,
        },
      });

      if (existingMember) {
        throw new AppError(status.CONFLICT, "User is already a team member");
      }

      const now = new Date();

      // Mark old pending invitations as expired
      await tx.invitation.updateMany({
        where: {
          businessId: context.businessId,
          email: payload.email,
          status: InvitationStatus.PENDING,
          expiresAt: {
            lte: now,
          },
        },
        data: {
          status: InvitationStatus.EXPIRED,
        },
      });

      const existingInvitation = await tx.invitation.findFirst({
        where: {
          businessId: context.businessId,
          email: payload.email,
          status: InvitationStatus.PENDING,
        },
        select: {
          id: true,
        },
      });

      if (existingInvitation) {
        throw new AppError(
          status.CONFLICT,
          "A pending invitation already exists",
        );
      }

      const invitation = await tx.invitation.create({
        data: {
          businessId: context.businessId,
          invitedById: context.userId,
          email: payload.email,
          role: payload.role,
          tokenHash: invitationToken.tokenHash,
          expiresAt: invitationToken.expiresAt,
          status: InvitationStatus.PENDING,
        },
        select: invitationSelect,
      });

      await tx.auditLog.create({
        data: {
          businessId: context.businessId,
          userId: context.userId,
          action: "TEAM.INVITED",
          entity: "Invitation",
          entityId: invitation.id,
          metadata: {
            email: invitation.email,
            role: invitation.role,
          },
          ipAddress: metadata.ipAddress,
          userAgent: metadata.userAgent,
        },
      });

      return {
        ...invitation,
        invitationLink: TeamUtils.generateInvitationLink(invitationToken.token),
      };
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new AppError(status.CONFLICT, "Invitation already exists");
    }

    throw error;
  }
};

// Retrieve business invitations
const getInvitations = async (
  context: BusinessContext,
  query: TeamPagination,
) => {
  const { page, limit } = query;

  const where: Prisma.InvitationWhereInput = {
    businessId: context.businessId,
  };

  const [invitations, total] = await prisma.$transaction(
    [
      prisma.invitation.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: invitationSelect,
      }),

      prisma.invitation.count({
        where,
      }),
    ],
    {
      isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
    },
  );

  const now = new Date();

  return {
    data: invitations.map((invitation) => ({
      ...invitation,
      status:
        invitation.status === InvitationStatus.PENDING &&
        invitation.expiresAt <= now
          ? InvitationStatus.EXPIRED
          : invitation.status,
    })),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// Accept an invitation
const acceptInvitation = async (
  userId: string,
  token: string,
  metadata: TeamRequestMetadata,
) => {
  const tokenHash = TeamUtils.hashInvitationToken(token);

  const existingInvitation = await prisma.invitation.findUnique({
    where: {
      tokenHash,
    },
    select: {
      id: true,
      businessId: true,
    },
  });

  if (!existingInvitation) {
    throw new AppError(status.BAD_REQUEST, "Invalid or expired invitation");
  }

  const result = await prisma.$transaction(async (tx) => {
    await lockBusiness(tx, existingInvitation.businessId);

    const invitation = await tx.invitation.findUnique({
      where: {
        id: existingInvitation.id,
      },
      select: {
        id: true,
        businessId: true,
        email: true,
        role: true,
        status: true,
        expiresAt: true,

        business: {
          select: {
            status: true,
          },
        },
      },
    });

    if (!invitation || invitation.status !== InvitationStatus.PENDING) {
      return null;
    }

    const now = new Date();

    if (invitation.expiresAt <= now) {
      await tx.invitation.update({
        where: {
          id: invitation.id,
        },
        data: {
          status: InvitationStatus.EXPIRED,
        },
      });

      return null;
    }

    if (invitation.business.status !== BusinessStatus.ACTIVE) {
      throw new AppError(status.FORBIDDEN, "Business is not active");
    }

    if (invitation.role === BusinessRole.OWNER) {
      throw forbidden();
    }

    const user = await tx.user.findFirst({
      where: {
        id: userId,
        isActive: true,
      },
      select: {
        id: true,
        email: true,
        emailVerifiedAt: true,
      },
    });

    if (!user) {
      throw new AppError(status.UNAUTHORIZED, "Account is unavailable");
    }

    if (user.email !== invitation.email) {
      throw new AppError(
        status.FORBIDDEN,
        "Invitation does not belong to this account",
      );
    }

    // Temporary exception for local testing.
    // Production requires verified email.
    if (env.NODE_ENV !== "development" && !user.emailVerifiedAt) {
      throw new AppError(
        status.FORBIDDEN,
        "Verify your email before accepting invitations",
      );
    }

    const existingMembership = await tx.membership.findUnique({
      where: {
        userId_businessId: {
          userId,
          businessId: invitation.businessId,
        },
      },
      select: {
        id: true,
        role: true,
        isActive: true,
      },
    });

    if (existingMembership?.isActive) {
      throw new AppError(status.CONFLICT, "User is already a team member");
    }

    if (existingMembership?.role === BusinessRole.OWNER) {
      throw forbidden();
    }

    // Reinvite previously removed employees
    const membership = existingMembership
      ? await tx.membership.update({
          where: {
            id: existingMembership.id,
          },
          data: {
            role: invitation.role,
            isActive: true,
          },
          select: memberSelect,
        })
      : await tx.membership.create({
          data: {
            userId,
            businessId: invitation.businessId,
            role: invitation.role,
            isActive: true,
          },
          select: memberSelect,
        });

    await tx.invitation.update({
      where: {
        id: invitation.id,
      },
      data: {
        status: InvitationStatus.ACCEPTED,
        acceptedAt: now,
      },
    });

    await tx.auditLog.create({
      data: {
        businessId: invitation.businessId,
        userId,
        action: "TEAM.INVITATION_ACCEPTED",
        entity: "Membership",
        entityId: membership.id,
        metadata: {
          invitationId: invitation.id,
          role: membership.role,
        },
        ipAddress: metadata.ipAddress,
        userAgent: metadata.userAgent,
      },
    });

    return membership;
  });

  // Throw outside the transaction so that
  // expired invitation updates are committed.
  if (!result) {
    throw new AppError(status.BAD_REQUEST, "Invalid or expired invitation");
  }

  return result;
};

// Revoke a pending invitation
const revokeInvitation = async (
  context: BusinessContext,
  invitationId: string,
  metadata: TeamRequestMetadata,
) => {
  return prisma.$transaction(async (tx) => {
    await lockBusiness(tx, context.businessId);

    const actor = await verifyActor(
      tx,
      context,
      BusinessPermission.INVITE_STAFF,
    );

    const invitation = await tx.invitation.findFirst({
      where: {
        id: invitationId,
        businessId: context.businessId,
      },
      select: {
        id: true,
        role: true,
        status: true,
        expiresAt: true,
      },
    });

    if (!invitation) {
      throw new AppError(status.NOT_FOUND, "Invitation not found");
    }

    if (
      invitation.role !== BusinessRole.STAFF &&
      actor.role !== BusinessRole.OWNER
    ) {
      throw forbidden();
    }

    if (
      invitation.status !== InvitationStatus.PENDING ||
      invitation.expiresAt <= new Date()
    ) {
      throw new AppError(status.CONFLICT, "Invitation is no longer pending");
    }

    const result = await tx.invitation.update({
      where: {
        id: invitation.id,
      },
      data: {
        status: InvitationStatus.REVOKED,
      },
      select: invitationSelect,
    });

    await tx.auditLog.create({
      data: {
        businessId: context.businessId,
        userId: context.userId,
        action: "TEAM.INVITATION_REVOKED",
        entity: "Invitation",
        entityId: invitation.id,
        ipAddress: metadata.ipAddress,
        userAgent: metadata.userAgent,
      },
    });

    return result;
  });
};

// Update a team member's role
const updateMemberRole = async (
  context: BusinessContext,
  membershipId: string,
  payload: UpdateMemberRoleInput,
  metadata: TeamRequestMetadata,
) => {
  return prisma.$transaction(async (tx) => {
    await lockBusiness(tx, context.businessId);

    await verifyActor(tx, context, BusinessPermission.MANAGE_TEAM);

    const membership = await tx.membership.findFirst({
      where: {
        id: membershipId,
        businessId: context.businessId,
        isActive: true,
      },
      select: memberSelect,
    });

    if (!membership) {
      throw new AppError(status.NOT_FOUND, "Team member not found");
    }

    if (
      membership.role === BusinessRole.OWNER ||
      membership.userId === context.userId
    ) {
      throw new AppError(
        status.FORBIDDEN,
        "Business owner role cannot be modified",
      );
    }

    if (membership.role === payload.role) {
      return membership;
    }

    const result = await tx.membership.update({
      where: {
        id: membership.id,
      },
      data: {
        role: payload.role,
      },
      select: memberSelect,
    });

    await tx.auditLog.create({
      data: {
        businessId: context.businessId,
        userId: context.userId,
        action: "TEAM.ROLE_UPDATED",
        entity: "Membership",
        entityId: membership.id,
        metadata: {
          previousRole: membership.role,
          newRole: result.role,
          targetUserId: membership.userId,
        },
        ipAddress: metadata.ipAddress,
        userAgent: metadata.userAgent,
      },
    });

    return result;
  });
};

// Deactivate a team membership
const removeMember = async (
  context: BusinessContext,
  membershipId: string,
  metadata: TeamRequestMetadata,
): Promise<void> => {
  await prisma.$transaction(async (tx) => {
    await lockBusiness(tx, context.businessId);

    await verifyActor(tx, context, BusinessPermission.MANAGE_TEAM);

    const membership = await tx.membership.findFirst({
      where: {
        id: membershipId,
        businessId: context.businessId,
        isActive: true,
      },
      select: {
        id: true,
        userId: true,
        role: true,
      },
    });

    if (!membership) {
      throw new AppError(status.NOT_FOUND, "Team member not found");
    }

    if (
      membership.role === BusinessRole.OWNER ||
      membership.userId === context.userId
    ) {
      throw new AppError(status.FORBIDDEN, "Business owner cannot be removed");
    }

    await tx.membership.update({
      where: {
        id: membership.id,
      },
      data: {
        isActive: false,
      },
    });

    await tx.auditLog.create({
      data: {
        businessId: context.businessId,
        userId: context.userId,
        action: "TEAM.MEMBER_REMOVED",
        entity: "Membership",
        entityId: membership.id,
        metadata: {
          targetUserId: membership.userId,
          role: membership.role,
        },
        ipAddress: metadata.ipAddress,
        userAgent: metadata.userAgent,
      },
    });
  });
};

export const TeamService = {
  getTeamMembers,
  inviteMember,
  getInvitations,
  acceptInvitation,
  revokeInvitation,
  updateMemberRole,
  removeMember,
};
