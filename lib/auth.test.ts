import { describe, expect, it } from "vitest";
import { isGuestUser } from "./auth";
import type { User } from "@supabase/supabase-js";

const user = (over: Partial<User> = {}) => ({ id: "u1", ...over }) as User;

describe("isGuestUser", () => {
  it("counts no session as a guest — nothing is committed either way", () => {
    expect(isGuestUser(null)).toBe(true);
  });

  it("counts an anonymous session as a guest", () => {
    expect(isGuestUser(user({ is_anonymous: true }))).toBe(true);
  });

  it("counts a registered session as real", () => {
    expect(isGuestUser(user({ is_anonymous: false }))).toBe(false);
    // An older session with no flag at all is a real account, matching the server's coalesce.
    expect(isGuestUser(user())).toBe(false);
  });
});

describe("resumeUpgrade", () => {
  const client = (session: unknown, user: unknown, error: unknown = null) =>
    ({ auth: { refreshSession: async () => ({ data: { session, user }, error }) } }) as never;

  it("is ready once the refreshed user is real", async () => {
    const { resumeUpgrade } = await import("./auth");
    expect(await resumeUpgrade(client(null, { id: "u", is_anonymous: false }))).toBe("ready");
  });

  it("a token that still says guest is sessionStale — there is no email round-trip any more", async () => {
    const { resumeUpgrade } = await import("./auth");
    expect(await resumeUpgrade(client(null, { id: "u", is_anonymous: true }))).toBe("sessionStale");
  });

  it("a failed refresh is sessionStale", async () => {
    const { resumeUpgrade } = await import("./auth");
    expect(await resumeUpgrade(client(null, null, { message: "x" }))).toBe("sessionStale");
  });
});
