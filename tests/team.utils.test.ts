import { describe, it, expect } from "vitest";

import { TeamUtils } from "../src/app/modules/team/team.utils.js";

describe("Team invitation utilities", () => {
  it("generates a secure invitation token", () => {
    const result = TeamUtils.generateInvitationToken();

    expect(result.token).toMatch(/^[a-f0-9]{64}$/);

    expect(result.tokenHash).toMatch(/^[a-f0-9]{64}$/);

    expect(result.token).not.toBe(result.tokenHash);
  });

  it("generates unique tokens", () => {
    const first = TeamUtils.generateInvitationToken();

    const second = TeamUtils.generateInvitationToken();

    expect(first.token).not.toBe(second.token);
  });

  it("hashes tokens consistently", () => {
    const result = TeamUtils.generateInvitationToken();

    expect(TeamUtils.hashInvitationToken(result.token)).toBe(result.tokenHash);
  });

  it("generates a future expiry date", () => {
    const result = TeamUtils.generateInvitationToken();

    expect(result.expiresAt.getTime()).toBeGreaterThan(Date.now());
  });

  it("generates a valid invitation link", () => {
    const { token } = TeamUtils.generateInvitationToken();

    const link = TeamUtils.generateInvitationLink(token);

    const url = new URL(link);

    expect(url.pathname).toBe("/accept-invitation");

    expect(new URLSearchParams(url.hash.slice(1)).get("token")).toBe(token);
  });
});
