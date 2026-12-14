import { describe, it, expect } from "vitest";
import { randomUUID } from "node:crypto";

import { TokenUtils } from "../src/app/lib/token.js";

import { PlatformRole } from "../src/generated/prisma/enums.js";

describe("Token utilities", () => {
  it("should generate and verify an access token", () => {
    const payload = {
      sub: randomUUID(),
      role: PlatformRole.USER,
      sessionId: randomUUID(),
    };

    const token = TokenUtils.generateAccessToken(payload);

    const decoded = TokenUtils.verifyAccessToken(token);

    expect(decoded).toMatchObject(payload);
  });

  it("should reject an invalid access token", () => {
    expect(() => TokenUtils.verifyAccessToken("invalid-token")).toThrow();
  });

  it("should generate unique refresh tokens", () => {
    const first = TokenUtils.generateRefreshToken();

    const second = TokenUtils.generateRefreshToken();

    expect(first).toHaveLength(128);
    expect(second).toHaveLength(128);
    expect(first).not.toBe(second);
  });

  it("should hash refresh tokens consistently", () => {
    const token = TokenUtils.generateRefreshToken();

    const first = TokenUtils.hashRefreshToken(token);

    const second = TokenUtils.hashRefreshToken(token);

    expect(first).toHaveLength(64);
    expect(first).toBe(second);
    expect(first).not.toBe(token);
  });
});
