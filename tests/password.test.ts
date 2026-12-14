import { describe, it, expect } from "vitest";

import { PasswordUtils } from "../src/app/lib/password.js";

describe("Password utilities", () => {
  const password = "a-long-test-password-123";

  it("should hash a password using Argon2id", async () => {
    const hash = await PasswordUtils.hashPassword(password);

    expect(hash).not.toBe(password);

    expect(hash.startsWith("$argon2id$")).toBe(true);
  });

  it("should verify the correct password", async () => {
    const hash = await PasswordUtils.hashPassword(password);

    const result = await PasswordUtils.verifyPassword(hash, password);

    expect(result).toBe(true);
  });

  it("should reject an incorrect password", async () => {
    const hash = await PasswordUtils.hashPassword(password);

    const result = await PasswordUtils.verifyPassword(
      hash,
      "incorrect-password",
    );

    expect(result).toBe(false);
  });
});
