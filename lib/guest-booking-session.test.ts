import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { fetchAvailability } from "./api/booking";
import { isNetworkFailure } from "./api/booking-errors";
import { ensureGuestSession } from "./auth";
import { C_NO_SESSION, phoneAuthErrorMessage, startPhoneVerification } from "./phone-auth";

/**
 * A signed-out visitor could not book on the website: `compute_availability` is
 * `authenticated` only, the wizard asked for times with no session, and the wall's
 * `updateUser` had no session to upgrade. These pin the three fixes.
 */

const ANON_JWT = `x.${btoa(JSON.stringify({ is_anonymous: true }))}.y`;
const REAL_JWT = `x.${btoa(JSON.stringify({ is_anonymous: false }))}.y`;

function fakeClient(opts: { signedIn?: boolean; anonFails?: boolean } = {}) {
  let user: { id: string; is_anonymous?: boolean } | null = opts.signedIn ? { id: "real" } : null;
  const calls: string[] = [];
  const auth = {
    getUser: vi.fn(async () => {
      calls.push("getUser");
      return { data: { user }, error: null };
    }),
    getSession: vi.fn(async () => {
      calls.push("getSession");
      return { data: { session: user ? { access_token: ANON_JWT } : null }, error: null };
    }),
    signInAnonymously: vi.fn(async () => {
      calls.push("signInAnonymously");
      await new Promise((r) => setTimeout(r, 5));
      if (opts.anonFails) return { data: { user: null }, error: new Error("rate limited") };
      user = { id: "guest", is_anonymous: true };
      return { data: { user }, error: null };
    }),
    updateUser: vi.fn(async () => {
      calls.push("updateUser");
      if (!user) return { data: { user: null }, error: new Error("Auth session missing!") };
      return { data: { user }, error: null };
    }),
    refreshSession: vi.fn(async () => {
      calls.push("refreshSession");
      return { data: { session: { access_token: REAL_JWT }, user }, error: null };
    }),
  };
  const rpc = vi.fn(async (name: string) => {
    calls.push(`rpc:${name}`);
    return user
      ? { data: [], error: null }
      : { data: null, error: { code: "42501", message: "permission denied for function compute_availability" } };
  });
  const functions = {
    invoke: vi.fn(async () => {
      calls.push("ticket");
      return { data: { ok: true }, error: null };
    }),
  };
  const client = { auth, rpc, functions } as unknown as SupabaseClient;
  return { client, auth, rpc, calls };
}

const range = {
  staffId: "s1",
  serviceIds: ["svc"],
  from: new Date("2026-12-27T00:00:00Z"),
  to: new Date("2026-12-28T00:00:00Z"),
};

describe("fetchAvailability for a signed-out visitor", () => {
  it("starts a guest session before asking for times", async () => {
    const { client, calls } = fakeClient();
    await expect(fetchAvailability(client, range)).resolves.toEqual([]);
    expect(calls.indexOf("signInAnonymously")).toBeLessThan(calls.indexOf("rpc:compute_availability"));
  });

  it("makes one guest, not one per stylist, when the day is asked for in parallel", async () => {
    const { client, auth } = fakeClient();
    await Promise.all([1, 2, 3, 4].map((i) => fetchAvailability(client, { ...range, staffId: `s${i}` })));
    expect(auth.signInAnonymously).toHaveBeenCalledTimes(1);
  });

  it("leaves a signed-in visitor's session alone", async () => {
    const { client, auth } = fakeClient({ signedIn: true });
    await fetchAvailability(client, range);
    expect(auth.signInAnonymously).not.toHaveBeenCalled();
    expect(auth.getUser).not.toHaveBeenCalled();
  });
});

describe("ensureGuestSession", () => {
  it("returns null when anonymous sign-in is refused, and lets a later call try again", async () => {
    const { client, auth } = fakeClient({ anonFails: true });
    expect(await ensureGuestSession(client)).toBeNull();
    expect(await ensureGuestSession(client)).toBeNull();
    expect(auth.signInAnonymously).toHaveBeenCalledTimes(2);
  });
});

describe("the wall's phone upgrade with no session yet", () => {
  const args = { phone: "+97517123456", captchaToken: "tok", installId: "inst" };

  it("creates the guest first, then asks for the code", async () => {
    const { client, calls } = fakeClient();
    await startPhoneVerification(client, args);
    expect(calls.filter((c) => c !== "getUser")).toEqual(["signInAnonymously", "ticket", "updateUser"]);
  });

  it("says so in plain words when no guest session can be started, and spends no ticket", async () => {
    const { client, auth, calls } = fakeClient({ anonFails: true });
    const caught = await startPhoneVerification(client, args).catch((e) => e);
    expect(phoneAuthErrorMessage(caught, { addingToAccount: true })).toBe(C_NO_SESSION);
    expect(calls).not.toContain("ticket");
    expect(auth.updateUser).not.toHaveBeenCalled();
  });
});

describe("isNetworkFailure", () => {
  it.each([
    ["Chrome", { message: "TypeError: Failed to fetch", code: "" }],
    ["Safari", { message: "Load failed" }],
    ["Firefox", { message: "NetworkError when attempting to fetch resource." }],
    ["a thrown TypeError", new TypeError("Failed to fetch")],
  ])("is true for %s", (_, error) => {
    expect(isNetworkFailure(error)).toBe(true);
  });

  it("is false for anything the server answered", () => {
    expect(isNetworkFailure({ code: "P0002", message: "slot taken" })).toBe(false);
    expect(isNetworkFailure({ code: "42501", message: "permission denied" })).toBe(false);
    expect(isNetworkFailure(null)).toBe(false);
  });
});
