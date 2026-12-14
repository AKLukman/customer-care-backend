import { describe, it, expect, vi } from "vitest";

import request from "supertest";

vi.mock("../src/app/lib/prisma.js", () => ({
  prisma: {
    $queryRaw: vi.fn(),
  },
}));

import app from "../src/app.js";
import { prisma } from "../src/app/lib/prisma.js";

describe("Database readiness", () => {
  it("should return 200 when the database is available", async () => {
    vi.mocked(prisma.$queryRaw).mockResolvedValueOnce([{ result: 1 }]);

    const response = await request(app).get("/api/v1/ready");

    expect(response.status).toBe(200);

    expect(response.body).toMatchObject({
      success: true,
      data: {
        status: "ready",
        database: "connected",
      },
    });
  });

  it("should return 503 when the database is unavailable", async () => {
    vi.mocked(prisma.$queryRaw).mockRejectedValueOnce(
      new Error("Database connection failed"),
    );

    const response = await request(app).get("/api/v1/ready");

    expect(response.status).toBe(503);

    expect(response.body).toEqual({
      success: false,
      message: "Database is unavailable",
    });
  });
});
