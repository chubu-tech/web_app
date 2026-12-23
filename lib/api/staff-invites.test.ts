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

describe("pendingInviteFromRow — what the owner reads", () => {
  it("a phone invite reads as +975 17 11 11 11", () => {
    const inv = pendingInviteFromRow({ ...base, email: null, phone: "+97517111111" });
    expect(inv.label).toBe("+975 17 11 11 11");
  });

  it("an email invite reads as its address", () => {
    const inv = pendingInviteFromRow({ ...base, email: "pema@test.dev", phone: null });
    expect(inv.label).toBe("pema@test.dev");
  });

  it("never reads 'null'", () => {
    for (const row of [
      { ...base, email: null, phone: "+97517111111" },
      { ...base, email: "a@b.co", phone: null },
      { ...base, email: "a@b.co" },
    ]) {
      expect(pendingInviteFromRow(row).label).not.toContain("null");
    }
  });
});

describe("createStaffPhoneInvite", () => {
  it("calls create_staff_phone_invite with the staff id and the E.164 number", async () => {
    const { createStaffPhoneInvite } = await import("./staff-invites");
    const calls: unknown[][] = [];
    const client = { rpc: async (...args: unknown[]) => (calls.push(args), { data: null, error: null }) };
    await createStaffPhoneInvite(client as never, "staff-1", "+97517111111");
    expect(calls).toEqual([["create_staff_phone_invite", { p_staff_id: "staff-1", p_phone: "+97517111111" }]]);
  });

  it("throws the server's refusal", async () => {
    const { createStaffPhoneInvite } = await import("./staff-invites");
    const client = { rpc: async () => ({ data: null, error: { code: "P0001", message: "staff member not found" } }) };
    await expect(createStaffPhoneInvite(client as never, "s", "+97517111111")).rejects.toMatchObject({ code: "P0001" });
  });
});
