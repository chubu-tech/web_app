import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

import {
  C_CAPTCHA,
  C_COOLDOWN,
  C_DAILY_LIMIT,
  C_RESET_EMAIL_FAILED,
  C_NO_ACCOUNT,
  C_PHONE_TAKEN,
  C_PHONE_TAKEN_ADDING,
  C_SEND_FAILED,
  C_TOO_MANY,
  C_UNAVAILABLE,
  C_BAD_NUMBER,
  C_WRONG_CODE,
  INSTALL_ID_KEY,
  OTP_LENGTH,
  OtpTicketError,
  PASSWORD_RESET_REDIRECT,
  RESEND_COOLDOWN_SECONDS,
  codeError,
  confirmPhoneVerification,
  formatCountdown,
  formatPhoneForDisplay,
  getInstallId,
  hasVerifiedPhone,
  isCompleteCode,
  parseLadder,
  passwordResetErrorMessage,
  phoneAuthErrorMessage,
  requestOtpTicket,
  resendLabel,
  secondsLeft,
  sendPasswordReset,
  sendPhoneCode,
  signInWithEmail,
  startPhoneVerification,
  verifyPhoneCode,
} from "./phone-auth";

/**
 * A client that records every call in order, so a test can say "the ticket came first".
 * Each surface answers with whatever the test put in `answers`.
 */
function fakeClient(answers: {
  invoke?: { data?: unknown; error?: unknown } | Error;
  signInWithOtp?: { error: unknown };
  updateUser?: { error: unknown };
  verifyOtp?: { data?: unknown; error: unknown };
  refreshSession?: { data: unknown; error: unknown };
  signInWithPassword?: { error: unknown };
  resetPasswordForEmail?: { error: unknown };
  rpc?: { data: unknown; error: unknown };
} = {}) {
  const calls: { name: string; args: unknown[] }[] = [];
  const record =
    (name: string, answer: () => unknown) =>
    async (...args: unknown[]) => {
      calls.push({ name, args });
      const a = answer();
      if (a instanceof Error) throw a;
      return a;
    };
  const profileUpdate = {
    update: vi.fn(() => profileUpdate),
    eq: vi.fn(() => profileUpdate),
    is: vi.fn(() => profileUpdate),
    or: vi.fn(async () => ({ error: null })),
  };
  const client = {
    functions: { invoke: record("invoke", () => answers.invoke ?? { data: { ok: true }, error: null }) },
    auth: {
      signInWithOtp: record("signInWithOtp", () => answers.signInWithOtp ?? { error: null }),
      updateUser: record("updateUser", () => answers.updateUser ?? { error: null }),
      verifyOtp: record("verifyOtp", () => answers.verifyOtp ?? { data: { user: { id: "u1" } }, error: null }),
      refreshSession: record(
        "refreshSession",
        () => answers.refreshSession ?? { data: { session: { access_token: "x" }, user: { id: "u1", is_anonymous: false } }, error: null },
      ),
      signInWithPassword: record("signInWithPassword", () => answers.signInWithPassword ?? { error: null }),
      resetPasswordForEmail: record("resetPasswordForEmail", () => answers.resetPasswordForEmail ?? { error: null }),
      getUser: async () => ({ data: { user: { id: "u1" } } }),
    },
    from: vi.fn(() => profileUpdate),
    rpc: record("rpc", () => answers.rpc ?? { data: { ladder: ["sms"] }, error: null }),
  };
  return { client: client as unknown as SupabaseClient, calls, profileUpdate };
}

const httpError = (status: number) => ({ name: "FunctionsHttpError", message: "x", context: { status } });

describe("constants", () => {
  it("codes are 8 digits and resends wait 60 seconds", () => {
    expect(OTP_LENGTH).toBe(8);
    expect(RESEND_COOLDOWN_SECONDS).toBe(60);
  });

  it("the reset link goes to the web page", () => {
    expect(PASSWORD_RESET_REDIRECT).toBe("https://bhutansalons.com/reset-password");
  });
});

describe("sendPhoneCode", () => {
  it("gets a ticket before it asks for the code, and creates the account with the app's metadata", async () => {
    const { client, calls } = fakeClient();
    await sendPhoneCode(client, {
      phone: "+97517123456",
      captchaToken: "tok",
      installId: "inst",
      createAccount: true,
      fullName: "  Pema  ",
      role: "owner",
    });
    expect(calls.map((c) => c.name)).toEqual(["invoke", "signInWithOtp"]);
    expect(calls[0].args).toEqual([
      "otp-ticket",
      { body: { phone: "+97517123456", token: "tok", install_id: "inst" } },
    ]);
    expect(calls[1].args).toEqual([
      {
        phone: "+97517123456",
        options: { shouldCreateUser: true, data: { full_name: "Pema", role: "owner" } },
      },
    ]);
  });

  it("signs in without creating anyone and without metadata", async () => {
    const { client, calls } = fakeClient();
    await sendPhoneCode(client, {
      phone: "+97517123456",
      captchaToken: "tok",
      installId: "inst",
      createAccount: false,
    });
    expect(calls[1].args).toEqual([
      { phone: "+97517123456", options: { shouldCreateUser: false, data: undefined } },
    ]);
  });

  it("leaves a blank name out of the metadata, as the app does", async () => {
    const { client, calls } = fakeClient();
    await sendPhoneCode(client, {
      phone: "+97517123456",
      captchaToken: "tok",
      installId: "inst",
      createAccount: true,
      fullName: "  ",
    });
    expect((calls[1].args[0] as { options: { data: unknown } }).options.data).toEqual({ role: "customer" });
  });

  it("sends no code when the ticket is refused", async () => {
    const { client, calls } = fakeClient({ invoke: { data: null, error: httpError(401) } });
    await expect(
      sendPhoneCode(client, { phone: "+97517123456", captchaToken: "t", installId: "i", createAccount: false }),
    ).rejects.toThrow(C_CAPTCHA);
    expect(calls.map((c) => c.name)).toEqual(["invoke"]);
  });

  it("throws the auth error so the form can name it", async () => {
    const { client } = fakeClient({ signInWithOtp: { error: { message: "plan_limit_reached" } } });
    await expect(
      sendPhoneCode(client, { phone: "+97517123456", captchaToken: "t", installId: "i", createAccount: false }),
    ).rejects.toMatchObject({ message: "plan_limit_reached" });
  });
});

describe("requestOtpTicket", () => {
  it.each([
    [400, C_CAPTCHA],
    [401, C_CAPTCHA],
    [429, C_TOO_MANY],
    [503, C_CAPTCHA],
  ])("maps HTTP %i to the contract's sentence", async (status, sentence) => {
    const { client } = fakeClient({ invoke: { data: null, error: httpError(status) } });
    const caught = await requestOtpTicket(client, { phone: "+97517123456", token: "t", installId: "i" }).catch((e) => e);
    expect(caught).toBeInstanceOf(OtpTicketError);
    expect(caught.message).toBe(sentence);
    expect(phoneAuthErrorMessage(caught)).toBe(sentence);
  });

  // QA 2026-12-23: the per-install cap is 10 a DAY, so "wait a few minutes" was untrue.
  it("a 429 for a daily cap says it is a daily limit", async () => {
    const err = {
      ...httpError(429),
      context: { status: 429, json: async () => ({ error: "rate_limited", window: "day" }) },
    };
    const { client } = fakeClient({ invoke: { data: null, error: err } });
    const caught = await requestOtpTicket(client, { phone: "+97517123456", token: "t", installId: "i" }).catch((e) => e);
    expect(caught.message).toBe(C_DAILY_LIMIT);
    expect(C_DAILY_LIMIT).toMatch(/day/);
    expect(C_DAILY_LIMIT).not.toMatch(/few minutes/);
  });

  it("a 429 for the hourly cap is still 'too many'", async () => {
    const err = {
      ...httpError(429),
      context: { status: 429, json: async () => ({ error: "rate_limited", window: "hour" }) },
    };
    const { client } = fakeClient({ invoke: { data: null, error: err } });
    const caught = await requestOtpTicket(client, { phone: "+97517123456", token: "t", installId: "i" }).catch((e) => e);
    expect(caught.message).toBe(C_TOO_MANY);
  });

  it("treats a network failure as a CAPTCHA failure", async () => {
    const { client } = fakeClient({ invoke: new Error("Failed to fetch") });
    await expect(
      requestOtpTicket(client, { phone: "+97517123456", token: "t", installId: "i" }),
    ).rejects.toThrow(C_CAPTCHA);
  });

  it("refuses to call without a token", async () => {
    const { client, calls } = fakeClient();
    await expect(
      requestOtpTicket(client, { phone: "+97517123456", token: "", installId: "i" }),
    ).rejects.toThrow(C_CAPTCHA);
    expect(calls).toHaveLength(0);
  });
});

describe("verifyPhoneCode", () => {
  it("checks the code as an sms OTP", async () => {
    const { client, calls } = fakeClient();
    await verifyPhoneCode(client, "+97517123456", "12345678");
    expect(calls[0]).toEqual({
      name: "verifyOtp",
      args: [{ phone: "+97517123456", token: "12345678", type: "sms" }],
    });
  });

  it("fills a missing profile name only (fill-only, never over a chosen one)", async () => {
    const { client, profileUpdate } = fakeClient();
    await verifyPhoneCode(client, "+97517123456", "12345678", "Pema");
    expect(profileUpdate.update).toHaveBeenCalledWith(expect.objectContaining({ full_name: "Pema" }));
    expect(profileUpdate.or).toHaveBeenCalledWith("full_name.is.null,full_name.eq.");
  });

  it("throws a wrong code", async () => {
    const { client } = fakeClient({ verifyOtp: { error: { code: "otp_expired", message: "Token has expired or is invalid" } } });
    const caught = await verifyPhoneCode(client, "+97517123456", "12345678").catch((e) => e);
    expect(phoneAuthErrorMessage(caught, { verifying: true })).toBe(C_WRONG_CODE);
  });
});

describe("adding a phone to the signed-in account (guest upgrade, email account)", () => {
  it("gets a ticket, then attaches the phone to the same user", async () => {
    const { client, calls } = fakeClient();
    await startPhoneVerification(client, {
      phone: "+97517123456",
      captchaToken: "tok",
      installId: "inst",
      fullName: "Pema",
    });
    expect(calls.map((c) => c.name)).toEqual(["invoke", "updateUser"]);
    expect(calls[1].args).toEqual([{ phone: "+97517123456", data: { full_name: "Pema" } }]);
  });

  it("confirms as a phone_change and refreshes the token — the stale-JWT fix", async () => {
    const { client, calls } = fakeClient();
    const outcome = await confirmPhoneVerification(client, "+97517123456", "12345678");
    expect(calls.map((c) => c.name)).toEqual(["verifyOtp", "refreshSession"]);
    expect(calls[0].args).toEqual([{ phone: "+97517123456", token: "12345678", type: "phone_change" }]);
    expect(outcome).toBe("ready");
  });

  it("keeps the same user id: nothing here signs anyone in or out", async () => {
    const { client, calls } = fakeClient();
    await startPhoneVerification(client, { phone: "+97517123456", captchaToken: "t", installId: "i" });
    await confirmPhoneVerification(client, "+97517123456", "12345678");
    expect(calls.map((c) => c.name)).not.toContain("signInWithOtp");
  });

  it("reports a token that still says guest as sessionStale, never as 'check your email'", async () => {
    const { client } = fakeClient({
      refreshSession: { data: { session: null, user: { id: "u1", is_anonymous: true } }, error: null },
    });
    expect(await confirmPhoneVerification(client, "+97517123456", "12345678")).toBe("sessionStale");
  });

  it("phone_exists while adding → the another-account sentence", async () => {
    const { client } = fakeClient({ updateUser: { error: { code: "phone_exists", message: "Phone number already registered" } } });
    const caught = await startPhoneVerification(client, {
      phone: "+97517123456",
      captchaToken: "t",
      installId: "i",
    }).catch((e) => e);
    expect(phoneAuthErrorMessage(caught, { addingToAccount: true })).toBe(C_PHONE_TAKEN_ADDING);
  });
});

describe("phoneAuthErrorMessage — the same sentences as the app", () => {
  const cases: [string, unknown, string][] = [
    ["Bhutan-only hook answer", { status: 400, message: "Invalid phone number: only Bhutan mobile numbers can get a code" }, C_BAD_NUMBER],
    ["cap / missing ticket", { status: 429, message: "Too many requests for this number. Try again later." }, C_TOO_MANY],
    ["provider failure", { status: 503, message: "Error sending code: we couldn't send a code right now" }, C_SEND_FAILED],
    ["empty Wixly wallet", { message: "plan_limit_reached" }, C_SEND_FAILED],
    ["switched off", { status: 503, message: "Error sending sms: text sign-in is unavailable right now" }, C_UNAVAILABLE],
    ["provider disabled", { code: "phone_provider_disabled", message: "Unsupported phone provider" }, C_UNAVAILABLE],
    ["sms_send_failed", { code: "sms_send_failed", message: "x" }, C_UNAVAILABLE],
    ["phone logins disabled", { message: "Phone logins are disabled" }, C_UNAVAILABLE],
    ["sms provider", { message: "Error with SMS provider" }, C_UNAVAILABLE],
    ["no account", { code: "otp_disabled", message: "Signups not allowed for otp" }, C_NO_ACCOUNT],
    ["number taken", { code: "phone_exists", message: "Phone number already registered by another user" }, C_PHONE_TAKEN],
    ["wrong code", { code: "otp_expired", message: "Token has expired or is invalid" }, C_WRONG_CODE],
    ["cooldown", { code: "over_sms_send_rate_limit", message: "For security purposes, you can only request this after 42 seconds." }, C_COOLDOWN],
    ["CAPTCHA", new OtpTicketError(C_CAPTCHA, 401), C_CAPTCHA],
  ];

  it.each(cases)("%s", (_label, error, sentence) => {
    expect(phoneAuthErrorMessage(error)).toBe(sentence);
  });

  it("never tells anybody to use email for a code failure (P14)", () => {
    for (const [, error] of cases) {
      expect(phoneAuthErrorMessage(error).toLowerCase()).not.toContain("email");
    }
  });

  it("names the step in the fallback", () => {
    expect(phoneAuthErrorMessage({ message: "???" })).toBe("Couldn't send a code to that number. Please try again.");
    expect(phoneAuthErrorMessage({ message: "???" }, { verifying: true })).toBe("Couldn't check that code. Please try again.");
  });

  it("names a network failure", () => {
    expect(phoneAuthErrorMessage(new TypeError("Failed to fetch"))).toBe(
      "Network trouble — check your connection and try again.",
    );
  });
});

describe("codes", () => {
  it("only a full 8-digit code is submitted", () => {
    expect(isCompleteCode("12345678")).toBe(true);
    expect(isCompleteCode("1234567")).toBe(false);
    expect(isCompleteCode("123456789")).toBe(false);
    expect(isCompleteCode("1234567a")).toBe(false);
  });

  it("explains a short or empty code", () => {
    expect(codeError("")).toBe("Enter the code from the text message.");
    expect(codeError("1234567")).toBe("That code is too short — check the text message.");
    expect(codeError("12345678")).toBeNull();
  });
});

describe("resend cooldown", () => {
  it("counts down from 60 and stops at 0", () => {
    const sentAt = 1_000_000;
    expect(secondsLeft(sentAt, sentAt)).toBe(60);
    expect(secondsLeft(sentAt, sentAt + 18_200)).toBe(42);
    expect(secondsLeft(sentAt, sentAt + 60_000)).toBe(0);
    expect(secondsLeft(sentAt, sentAt + 90_000)).toBe(0);
    expect(secondsLeft(null, sentAt)).toBe(0);
  });

  it("reads as m:ss", () => {
    expect(formatCountdown(60)).toBe("1:00");
    expect(formatCountdown(42)).toBe("0:42");
    expect(formatCountdown(5)).toBe("0:05");
  });

  it("labels the resend by ladder: WhatsApp first offers SMS once, then 'Resend code'", () => {
    expect(resendLabel(["sms"], 0)).toBe("Resend code");
    expect(resendLabel(["whatsapp", "sms"], 0)).toBe("Send by SMS instead");
    expect(resendLabel(["whatsapp", "sms"], 1)).toBe("Resend code");
  });
});

describe("parseLadder", () => {
  it("reads the RPC's answer and treats anything odd as SMS", () => {
    expect(parseLadder({ ladder: ["sms"] })).toEqual(["sms"]);
    expect(parseLadder({ ladder: ["whatsapp", "sms"] })).toEqual(["whatsapp", "sms"]);
    expect(parseLadder({ ladder: [] })).toEqual([]);
    expect(parseLadder(null)).toEqual(["sms"]);
    expect(parseLadder({ ladder: ["telegram", "sms"] })).toEqual(["sms"]);
  });
});

describe("getInstallId", () => {
  it("keeps one random id per browser under tho_install_id", () => {
    const store = new Map<string, string>();
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
    const first = getInstallId(storage, () => "id-1");
    const second = getInstallId(storage, () => "id-2");
    expect(first).toBe("id-1");
    expect(second).toBe("id-1");
    expect(store.get(INSTALL_ID_KEY)).toBe("id-1");
  });

  it("still answers when storage is unavailable", () => {
    const broken = {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("denied");
      },
    };
    expect(getInstallId(broken, () => "fresh")).toBe("fresh");
    expect(getInstallId(null, () => "fresh2")).toBe("fresh2");
  });
});

describe("hasVerifiedPhone", () => {
  it("needs both a phone and phone_confirmed_at on the auth user", () => {
    expect(hasVerifiedPhone({ phone: "97517123456", phone_confirmed_at: "2026-12-23T00:00:00Z" })).toBe(true);
    expect(hasVerifiedPhone({ phone: "97517123456" })).toBe(false);
    expect(hasVerifiedPhone({ phone: "", phone_confirmed_at: "2026-12-23T00:00:00Z" })).toBe(false);
    expect(hasVerifiedPhone(null)).toBe(false);
  });
});

describe("formatPhoneForDisplay", () => {
  it("shows a Bhutan number as +975 17 12 34 56, with or without gotrue's missing +", () => {
    expect(formatPhoneForDisplay("+97517123456")).toBe("+975 17 12 34 56");
    expect(formatPhoneForDisplay("97517123456")).toBe("+975 17 12 34 56");
  });

  it("leaves anything else readable rather than mangled", () => {
    expect(formatPhoneForDisplay("+14155550100")).toBe("+14155550100");
  });
});

describe("email sign-in (existing accounts only)", () => {
  it("signs in with a password", async () => {
    const { client, calls } = fakeClient();
    await signInWithEmail(client, " a@b.co ", "pw123456");
    expect(calls[0]).toEqual({ name: "signInWithPassword", args: [{ email: "a@b.co", password: "pw123456" }] });
  });

  it("sends the reset link to the web page", async () => {
    const { client, calls } = fakeClient();
    await sendPasswordReset(client, " a@b.co ");
    expect(calls[0]).toEqual({
      name: "resetPasswordForEmail",
      args: ["a@b.co", { redirectTo: "https://bhutansalons.com/reset-password" }],
    });
  });
});

describe("QA 2026-12-23 copy", () => {
  it("the hook's no-ticket refusal is about the security check", () => {
    const e = {
      name: "AuthApiError",
      status: 429,
      message: "Security check needed: the check that you're not a robot didn't go through. Try again.",
    };
    expect(phoneAuthErrorMessage(e)).toBe(C_CAPTCHA);
  });

  it("Q9: the empty-wallet answer, and its echo on Auth's retry, read 'couldn't send'", () => {
    const e = { name: "AuthApiError", status: 503, message: "Error sending code: we couldn't send a code right now" };
    expect(phoneAuthErrorMessage(e)).toBe(C_SEND_FAILED);
  });

  it("a reset email that can't go out says so", () => {
    for (const e of [
      { name: "AuthApiError", status: 500, code: "unexpected_failure", message: "Error sending recovery email" },
      { name: "AuthApiError", status: 400, code: "email_address_invalid", message: 'Email address "a@b.test" is invalid' },
    ]) {
      expect(passwordResetErrorMessage(e)).toBe(C_RESET_EMAIL_FAILED);
    }
    expect(C_RESET_EMAIL_FAILED).toBe("We couldn't send the reset email right now. Please try again later.");
    expect(passwordResetErrorMessage({ status: 429, message: "email rate limit exceeded" })).toBe(C_TOO_MANY);
    expect(passwordResetErrorMessage(new TypeError("Failed to fetch"))).toMatch(/Network trouble/);
  });
});
