import express from "express";
import request from "supertest";
import { randomUUID } from "node:crypto";

import { describe, it, expect, vi, beforeEach } from "vitest";

import {
  BusinessRole,
  BusinessStatus,
  PlatformRole,
} from "../src/generated/prisma/enums.js";

vi.mock("../src/app/lib/prisma.js", () => ({
  prisma: {
    membership: {
      findUnique: vi.fn(),
    },
  },
}));

import { prisma } from "../src/app/lib/prisma.js";

import { authorizeBusiness } from "../src/app/middleware/authorizeBusiness.js";

import globalErrorHandler from "../src/app/middleware/globalErrorHandler.js";

const userId = randomUUID();
const businessId = randomUUID();
const membershipId = randomUUID();

const createMembership = (
  role: BusinessRole = BusinessRole.OWNER,
  businessStatus: BusinessStatus = BusinessStatus.ACTIVE,
  isActive = true,
) => ({
  id: membershipId,
  userId,
  businessId,
  role,
  isActive,
  user: {
    isActive: true,
  },
  business: {
    id: businessId,
    status: businessStatus,
  },
});

const createTestApp = (
  authenticated = true,
  allowedRoles: readonly BusinessRole[] = [
    BusinessRole.OWNER,
    BusinessRole.MANAGER,
  ],
) => {
  const app = express();

  app.use((req, _res, next) => {
    if (authenticated) {
      req.user = {
        id: userId,
        platformRole: PlatformRole.USER,
        sessionId: randomUUID(),
      };
    }

    next();
  });

  app.get(
    "/businesses/:businessId",
    authorizeBusiness(allowedRoles),
    (req, res) => {
      res.status(200).json({
        success: true,
        data: req.business,
      });
    },
  );

  app.use(globalErrorHandler);

  return app;
};

const membershipMock = vi.mocked(prisma.membership.findUnique);

describe("Business authorization middleware", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("rejects unauthenticated requests", async () => {
    const response = await request(createTestApp(false)).get(
      `/businesses/${businessId}`,
    );

    expect(response.status).toBe(401);
    expect(membershipMock).not.toHaveBeenCalled();
  });

  it("rejects invalid business IDs", async () => {
    const response = await request(createTestApp()).get(
      "/businesses/invalid-id",
    );

    expect(response.status).toBe(400);
    expect(membershipMock).not.toHaveBeenCalled();
  });

  it("allows an owner", async () => {
    membershipMock.mockResolvedValueOnce(createMembership());

    const response = await request(createTestApp()).get(
      `/businesses/${businessId}`,
    );

    expect(response.status).toBe(200);
    expect(response.body.data.role).toBe(BusinessRole.OWNER);

    expect(membershipMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId_businessId: {
            userId,
            businessId,
          },
        },
      }),
    );
  });

  it("allows a manager", async () => {
    membershipMock.mockResolvedValueOnce(
      createMembership(BusinessRole.MANAGER),
    );

    const response = await request(createTestApp()).get(
      `/businesses/${businessId}`,
    );

    expect(response.status).toBe(200);
  });

  it("rejects a staff member without permission", async () => {
    membershipMock.mockResolvedValueOnce(createMembership(BusinessRole.STAFF));

    const response = await request(createTestApp()).get(
      `/businesses/${businessId}`,
    );

    expect(response.status).toBe(403);
  });

  it("rejects a non-member", async () => {
    membershipMock.mockResolvedValueOnce(null);

    const response = await request(createTestApp()).get(
      `/businesses/${businessId}`,
    );

    expect(response.status).toBe(404);
  });

  it("rejects inactive memberships", async () => {
    membershipMock.mockResolvedValueOnce(
      createMembership(BusinessRole.OWNER, BusinessStatus.ACTIVE, false),
    );

    const response = await request(createTestApp()).get(
      `/businesses/${businessId}`,
    );

    expect(response.status).toBe(404);
  });

  it("rejects suspended businesses", async () => {
    membershipMock.mockResolvedValueOnce(
      createMembership(BusinessRole.OWNER, BusinessStatus.SUSPENDED),
    );

    const response = await request(createTestApp()).get(
      `/businesses/${businessId}`,
    );

    expect(response.status).toBe(403);
  });
});
