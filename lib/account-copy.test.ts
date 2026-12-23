import { describe, expect, it } from "vitest";

import { BLOCKED_COPY } from "./account-blocked-copy";
import { DELETE_ACCOUNT_REMOVED_PROFILE } from "./account-copy";
import { ownerErrorMessage } from "./api/owner-errors";

describe("no copy assumes the account has an email (spec 2026-12-23 §5.6)", () => {
  it("the blocked page points a suspended person at support, not at 'the email you received'", () => {
    expect(BLOCKED_COPY.suspended.detail).not.toMatch(/reply to the email/i);
    expect(BLOCKED_COPY.suspended.detail).toContain("thobhutansalons@gmail.com");
    for (const copy of Object.values(BLOCKED_COPY)) {
      expect(copy.body + copy.detail).not.toMatch(/same email|your email/i);
    }
  });

  it("deleting an account frees the number or the email, whichever it had", () => {
    expect(DELETE_ACCOUNT_REMOVED_PROFILE).toBe(
      "Your profile and sign-in — your name, mobile number, email if you had one, and photo. The number or email becomes free to use again",
    );
  });

  it("create_business's P0003 no longer asks for an email", () => {
    expect(ownerErrorMessage("createSalon", { code: "P0003", message: "x" })).toBe(
      "Create an account before listing a salon.",
    );
  });
});
