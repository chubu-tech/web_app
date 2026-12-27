import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { friendlyAuthError, upgradeGuest } from "./auth";
import {
  EMAIL_CODE_WRONG,
  emailCodeError,
  emailVerificationMessage,
  isEmailNotConfirmed,
  isEmailSentRecently,
  isTakenSignUp,
  resendGuestEmail,
  verifyGuestEmail,
  verifySignUpEmail,
} from "./email-verification";

const jwt = (anon: boolean) => `x.${btoa(JSON.stringify({ is_anonymous: anon }))}.y`;
const EXPIRED = { message: "Token has expired or is invalid", code: "otp_expired", status: 403 };

function fake(over: Record<string, unknown> = {}, anonAfter = false) {
  const auth = {
    getUser: vi.fn(async () => ({ data: { user: { id: "u1" } }, error: null })),
    verifyOtp: vi.fn(async () => ({ data: { user: { id: "u1" }, session: {} }, error: null })),
    signInWithPassword: vi.fn(async () => ({ data: {}, error: null })),
    updateUser: vi.fn(async () => ({ data: {}, error: null })),
    resend: vi.fn(async () => ({ data: {}, error: null })),
    refreshSession: vi.fn(async () => ({
      data: { session: { access_token: jwt(anonAfter) }, user: { id: "u1" } },
      error: null,
    })),
    ...over,
  };
  const eq = vi.fn(async () => ({ error: null }));
  const update = vi.fn(() => ({ eq }));
  return { client: { auth, from: () => ({ update }) } as unknown as SupabaseClient, auth, update };
}

const signUp = { email: " a@b.com ", code: "123456", password: "hunter22", newPassword: true };

describe("sign-up code", () => {
  it("verifies, then sets the password this person typed", async () => {
    const { client, auth } = fake();
    await verifySignUpEmail(client, signUp);
    expect(auth.verifyOtp).toHaveBeenCalledWith({ email: "a@b.com", token: "123456", type: "signup" });
    expect(auth.updateUser).toHaveBeenCalledWith({ password: "hunter22" });
  });

  it("the password already being that one is fine; any other refusal is not", async () => {
    const same = fake({ updateUser: vi.fn(async () => ({ error: { code: "same_password", message: "" } })) });
    await expect(verifySignUpEmail(same.client, signUp)).resolves.toBeUndefined();
    const other = fake({ updateUser: vi.fn(async () => ({ error: { code: "x", message: "boom" } })) });
    await expect(verifySignUpEmail(other.client, signUp)).rejects.toMatchObject({ code: "x" });
  });

  it("leaves the password alone when it came from sign-in", async () => {
    const { client, auth } = fake();
    await verifySignUpEmail(client, { ...signUp, newPassword: false });
    expect(auth.updateUser).not.toHaveBeenCalled();
  });

  it("a code spent by the email's link still gets in", async () => {
    const { client } = fake({ verifyOtp: vi.fn(async () => ({ data: {}, error: EXPIRED })) });
    await expect(verifySignUpEmail(client, signUp)).resolves.toBeUndefined();
  });

  it("a wrong code reports the code, not the failed sign-in", async () => {
    const { client } = fake({
      verifyOtp: vi.fn(async () => ({ data: {}, error: EXPIRED })),
      signInWithPassword: vi.fn(async () => ({ error: { message: "Email not confirmed" } })),
    });
    const caught = await verifySignUpEmail(client, signUp).catch((e) => e);
    expect(emailVerificationMessage(caught)).toBe(EMAIL_CODE_WRONG);
  });
});

describe("guest code", () => {
  const guest = { email: "a@b.com", code: "123456", fullName: "Tashi" };

  it("uses the email_change code and saves the name", async () => {
    const { client, auth, update } = fake();
    expect(await verifyGuestEmail(client, guest)).toBe("ready");
    expect(auth.verifyOtp).toHaveBeenCalledWith({ email: "a@b.com", token: "123456", type: "email_change" });
    expect(update).toHaveBeenCalledWith({ full_name: "Tashi" });
  });

  it("a wrong code throws; a verified guest with a stale token offers Continue", async () => {
    const wrong = fake({ verifyOtp: vi.fn(async () => ({ data: {}, error: EXPIRED })) }, true);
    await expect(verifyGuestEmail(wrong.client, guest)).rejects.toMatchObject({ code: "otp_expired" });
    expect(await verifyGuestEmail(fake({}, true).client, guest)).toBe("sessionStale");
  });

  it("re-sends through updateUser, because auth.resend mails a guest nothing", async () => {
    const { client, auth } = fake();
    await resendGuestEmail(client, "a@b.com");
    expect(auth.updateUser).toHaveBeenCalledWith({ email: "a@b.com" });
    expect(auth.resend).not.toHaveBeenCalled();
  });

  it("a second try after a mistyped address keeps the stored password", async () => {
    const updateUser = vi
      .fn()
      .mockResolvedValueOnce({ error: { code: "same_password", message: "" } })
      .mockResolvedValue({ error: null });
    const { client } = fake({ updateUser }, true);
    const r = await upgradeGuest(client, "right@b.com", "hunter22", "Tashi");
    expect(r).toEqual({ ok: true, outcome: "awaitingEmailConfirmation" });
    expect(updateUser).toHaveBeenLastCalledWith({ email: "right@b.com", data: { full_name: "Tashi" } });
  });
});

describe("reading Supabase's answers", () => {
  it("spots a taken address behind a sign-up that looks successful", () => {
    expect(isTakenSignUp({ session: null, user: { identities: [] } })).toBe(true);
    expect(isTakenSignUp({ session: null, user: { identities: [{}] } })).toBe(false);
    expect(isTakenSignUp({ session: {}, user: { identities: [] } })).toBe(false);
  });

  it("knows an unverified account from a wrong password", () => {
    expect(isEmailNotConfirmed({ message: "Email not confirmed" })).toBe(true);
    expect(isEmailNotConfirmed({ message: "Invalid login credentials" })).toBe(false);
  });

  it("tells the one-a-minute limit from the hourly cap, which share a code", () => {
    const code = "over_email_send_rate_limit";
    expect(isEmailSentRecently({ code, message: "For security purposes, you can only request this after 40 seconds." })).toBe(true);
    expect(isEmailSentRecently({ code, message: "email rate limit exceeded" })).toBe(false);
  });

  it("accepts 6 to 10 digits", () => {
    expect(emailCodeError("123456")).toBeNull();
    expect(emailCodeError("12345678")).toBeNull();
    expect(emailCodeError("")).toMatch(/Enter the code/);
    expect(emailCodeError("12345")).toMatch(/whole code/);
  });

  it("says why an email did not go out", () => {
    expect(friendlyAuthError({ message: "Error sending confirmation email" })).toMatch(/couldn't send the email/);
    expect(friendlyAuthError({ message: "email rate limit exceeded" })).toMatch(/Too many attempts/);
  });
});
