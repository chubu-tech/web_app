import { describe, expect, it } from "vitest";

import { pendingInviteFromRow } from "./staff-invites";

const base = {
  id: "inv1",
  created_at: "2026-12-11T04:00:00Z",
  expires_at: "2026-12-18T04:00:00Z",
};

describe("pendingInviteFromRow", () => {
  it("an email invite shows its email", () => {
    const inv = pendingInviteFromRow({ ...base, email: "pema@test.dev", phone: null });
    expect(inv.address).toBe("pema@test.dev");
    expect(inv.channel).toBe("email");
    expect(inv.phone).toBeNull();
  });

  it("a phone invite (no email) shows the number instead of a blank", () => {
    const inv = pendingInviteFromRow({ ...base, email: null, phone: "+97517111111" });
    expect(inv.address).toBe("+97517111111");
    expect(inv.channel).toBe("phone");
    expect(inv.email).toBeNull();
  });

  it("a row from before the phone column existed reads as an email invite", () => {
    const inv = pendingInviteFromRow({ ...base, email: "old@test.dev" });
    expect(inv.address).toBe("old@test.dev");
    expect(inv.channel).toBe("email");
    expect(inv.phone).toBeNull();
  });

  it("parses the dates", () => {
    const inv = pendingInviteFromRow({ ...base, email: "a@b.co" });
    expect(inv.createdAt.toISOString()).toBe("2026-12-11T04:00:00.000Z");
    expect(inv.expiresAt.toISOString()).toBe("2026-12-18T04:00:00.000Z");
  });
});
