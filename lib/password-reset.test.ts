import { describe, expect, it, vi } from "vitest";

import {
  LINK_EXPIRED,
  PASSWORD_CHANGED,
  establishRecoverySession,
  readRecoveryLink,
  resetPasswordProblems,
  setNewPassword,
} from "./password-reset";

describe("readRecoveryLink", () => {
  it("reads a token_hash link (works on any device)", () => {
    expect(readRecoveryLink({ search: "?token_hash=abc&type=recovery", hash: "" })).toEqual({
      kind: "token_hash",
      tokenHash: "abc",
    });
  });

  it("reads a PKCE code", () => {
    expect(readRecoveryLink({ search: "?code=xyz", hash: "" })).toEqual({ kind: "code", code: "xyz" });
  });

  it("reads implicit-flow tokens from the fragment", () => {
    expect(
      readRecoveryLink({ search: "", hash: "#access_token=a&refresh_token=r&type=recovery" }),
    ).toEqual({ kind: "tokens", accessToken: "a", refreshToken: "r" });
  });

  it("an error from Supabase (expired, used) is an error", () => {
    expect(
      readRecoveryLink({ search: "", hash: "#error=access_denied&error_code=otp_expired" }),
    ).toEqual({ kind: "error" });
    expect(readRecoveryLink({ search: "?error_description=Email+link+is+invalid", hash: "" })).toEqual({
      kind: "error",
    });
  });

  it("nothing at all is none", () => {
    expect(readRecoveryLink({ search: "", hash: "" })).toEqual({ kind: "none" });
  });
});

function fakeAuth(over: Record<string, unknown> = {}) {
  const auth = {
    verifyOtp: vi.fn(async () => ({ data: { session: {} }, error: null })),
    exchangeCodeForSession: vi.fn(async () => ({ data: { session: {} }, error: null })),
    setSession: vi.fn(async () => ({ data: { session: {} }, error: null })),
    getSession: vi.fn(async () => ({ data: { session: null }, error: null })),
    updateUser: vi.fn(async () => ({ data: {}, error: null })),
    signOut: vi.fn(async () => ({ error: null })),
    ...over,
  };
  return { client: { auth } as never, auth };
}

describe("establishRecoverySession", () => {
  it("verifies a token_hash as a recovery OTP", async () => {
    const { client, auth } = fakeAuth();
    expect(await establishRecoverySession(client, { kind: "token_hash", tokenHash: "abc" })).toBe(true);
    expect(auth.verifyOtp).toHaveBeenCalledWith({ token_hash: "abc", type: "recovery" });
  });

  it("uses the session the client already exchanged for a code, else exchanges it", async () => {
    const already = fakeAuth({ getSession: vi.fn(async () => ({ data: { session: { access_token: "t" } }, error: null })) });
    expect(await establishRecoverySession(already.client, { kind: "code", code: "c" })).toBe(true);
    expect(already.auth.exchangeCodeForSession).not.toHaveBeenCalled();

    const fresh = fakeAuth();
    expect(await establishRecoverySession(fresh.client, { kind: "code", code: "c" })).toBe(true);
    expect(fresh.auth.exchangeCodeForSession).toHaveBeenCalledWith("c");
  });

  it("sets the session from fragment tokens", async () => {
    const { client, auth } = fakeAuth();
    expect(
      await establishRecoverySession(client, { kind: "tokens", accessToken: "a", refreshToken: "r" }),
    ).toBe(true);
    expect(auth.setSession).toHaveBeenCalledWith({ access_token: "a", refresh_token: "r" });
  });

  it("no recovery session: an error link, no link, or a refused token", async () => {
    const { client } = fakeAuth({
      verifyOtp: vi.fn(async () => ({ data: { session: null }, error: { code: "otp_expired" } })),
    });
    expect(await establishRecoverySession(client, { kind: "error" })).toBe(false);
    expect(await establishRecoverySession(client, { kind: "none" })).toBe(false);
    expect(await establishRecoverySession(client, { kind: "token_hash", tokenHash: "old" })).toBe(false);
  });
});

describe("resetPasswordProblems", () => {
  it("applies the new-password rule", () => {
    expect(resetPasswordProblems("short1", "short1").password).toBe(
      "Use at least 8 characters.",
    );
  });

  it("catches a mismatch", () => {
    expect(resetPasswordProblems("goodpass1", "goodpass2")).toEqual({
      password: null,
      confirm: "The two passwords don't match.",
    });
  });

  it("passes a good matching pair", () => {
    expect(resetPasswordProblems("goodpass1", "goodpass1")).toEqual({ password: null, confirm: null });
  });
});

describe("setNewPassword", () => {
  it("updates the password, then signs this browser out so 'sign in here' is true", async () => {
    const { client, auth } = fakeAuth();
    await setNewPassword(client, "goodpass1");
    expect(auth.updateUser).toHaveBeenCalledWith({ password: "goodpass1" });
    expect(auth.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("throws a refusal and keeps the session", async () => {
    const { client, auth } = fakeAuth({
      updateUser: vi.fn(async () => ({ data: null, error: { message: "New password should be different from the old password." } })),
    });
    await expect(setNewPassword(client, "goodpass1")).rejects.toBeTruthy();
    expect(auth.signOut).not.toHaveBeenCalled();
  });
});

describe("copy", () => {
  it("says what happened", () => {
    expect(PASSWORD_CHANGED).toBe("Password changed — sign in in the app or here");
    expect(LINK_EXPIRED).toBe("This link has expired");
  });
});
