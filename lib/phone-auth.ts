import type { SupabaseClient } from "@supabase/supabase-js";
import { resumeUpgrade, type GuestUpgrade } from "./auth";
import { BHUTAN_CALLING_CODE, formatLocal, toLocal } from "./bhutan-phone";

/**
 * Phone-first sign-in (Tho 1.9.0, spec 2026-12-23 §5–§6): the calls, the rules and the copy.
 *
 * A port of the app's `Api.sendPhoneCode` / `verifyPhoneCode` / `startPhoneVerification` /
 * `confirmPhoneVerification` and `phoneAuthErrorMessage`, plus the CAPTCHA ticket in front of
 * every code request. **Every user-facing sentence here is in the contract and is identical in
 * the app** — change one and the other has to change with it.
 *
 * The shape of one code request, wherever it happens (sign-in, create account, every resend,
 * guest upgrade, adding a phone to an email account):
 *
 * 1. a Turnstile token (`components/auth/turnstile.tsx`),
 * 2. `otp-ticket` trades it for a one-use, two-minute ticket for that number,
 * 3. `signInWithOtp` or `updateUser({ phone })` — the Send SMS hook consumes the ticket, and
 *    without one refuses with "Too many requests…".
 *
 * Everything here takes the client as an argument so it can be tested with a fake one.
 */

// ---- the contract's copy --------------------------------------------------------------

export const C_CAPTCHA = "We couldn't check you're not a robot. Please try again.";
export const C_SEND_FAILED = "We couldn't send a code right now. Please try again later.";
export const C_UNAVAILABLE =
  "Signing in with a code isn't working right now. Please try again later.";
export const C_TOO_MANY = "Too many attempts just now. Please wait a few minutes and try again.";
/** The CAPTCHA ticket's daily caps (10 a day per install, 100 per IP): minutes won't help. */
export const C_DAILY_LIMIT =
  "You've asked for the most codes allowed in a day. Please try again tomorrow.";
/** "Forgot password?" when the reset email can't go out (mailer down, no SMTP, address refused). */
export const C_RESET_EMAIL_FAILED =
  "We couldn't send the reset email right now. Please try again later.";
export const C_COOLDOWN = "A code was sent moments ago. Wait a minute before asking for another.";
export const C_BAD_NUMBER = "That number doesn't look right. Check it and try again.";
export const C_WRONG_CODE = "That code is wrong or has expired. Check it, or send a new one.";
export const C_PHONE_TAKEN_ADDING =
  "That number is on another Tho account. Use a different number, or contact support.";
export const C_PHONE_TAKEN = "That number already belongs to an account. Sign in with it instead.";
export const C_NO_ACCOUNT =
  "There's no account with this number yet. Switch to Create account to make one.";
export const C_NETWORK = "Network trouble — check your connection and try again.";
export const C_NEVER_ASKS = "Tho will never call or message you asking for this code.";

// ---- rules -------------------------------------------------------------------------------

/** Codes are 8 digits (Supabase Auth config). Only a full code is ever submitted. */
export const OTP_LENGTH = 8;

/**
 * How long "Resend code" waits after a code goes out — Supabase Auth's per-number SMS
 * interval. Asking sooner only earns `over_sms_send_rate_limit`.
 */
export const RESEND_COOLDOWN_SECONDS = 60;

/** Where the password-reset email sends people. The app uses the same URL (D20). */
export const PASSWORD_RESET_REDIRECT = "https://bhutansalons.com/reset-password";

/** localStorage key for this browser's install id; the app uses the same name. */
export const INSTALL_ID_KEY = "tho_install_id";

export function isCompleteCode(code: string): boolean {
  return new RegExp(`^\\d{${OTP_LENGTH}}$`).test(code);
}

/** Why `code` can't be submitted yet, or null. */
export function codeError(code: string): string | null {
  const c = code.trim();
  if (c.length === 0) return "Enter the code from the text message.";
  if (!isCompleteCode(c)) return "That code is too short — check the text message.";
  return null;
}

/** Whole seconds until a resend is allowed; 0 when it is, or when nothing was sent. */
export function secondsLeft(
  sentAtMs: number | null,
  nowMs: number,
  cooldownSeconds: number = RESEND_COOLDOWN_SECONDS,
): number {
  if (sentAtMs == null) return 0;
  const left = Math.ceil((sentAtMs + cooldownSeconds * 1000 - nowMs) / 1000);
  return Math.max(0, Math.min(cooldownSeconds, left));
}

export function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = String(seconds % 60).padStart(2, "0");
  return `${m}:${s}`;
}

// ---- channels ----------------------------------------------------------------------------

export type OtpChannel = "whatsapp" | "sms";

/**
 * `otp_channels()`'s `{ ladder }`. Anything unreadable is `["sms"]` — the contract's rule for
 * any error — and unknown channel names are dropped. `[]` (every channel off) is kept: the
 * send will then fail with the unavailable sentence, which is the truth.
 */
export function parseLadder(data: unknown): OtpChannel[] {
  const raw = (data as { ladder?: unknown } | null)?.ladder;
  if (!Array.isArray(raw)) return ["sms"];
  if (raw.length === 0) return [];
  const known = raw.filter((c): c is OtpChannel => c === "whatsapp" || c === "sms");
  return known.length > 0 ? known : ["sms"];
}

let ladderOnce: Promise<OtpChannel[]> | null = null;

/** The delivery ladder, asked once per page load (the contract's "cache per app run"). */
export function fetchOtpLadder(supabase: SupabaseClient): Promise<OtpChannel[]> {
  ladderOnce ??= Promise.resolve(supabase.rpc("otp_channels"))
    .then(({ data, error }) => (error ? (["sms"] as OtpChannel[]) : parseLadder(data)))
    .catch(() => ["sms"] as OtpChannel[]);
  return ladderOnce;
}

export function whatsappFirst(ladder: OtpChannel[]): boolean {
  return ladder[0] === "whatsapp";
}

/**
 * The resend button's words. WhatsApp first: the first resend is the SMS fallback, so it
 * says so; after that, and always on the SMS ladder, "Resend code".
 */
export function resendLabel(ladder: OtpChannel[], resendsSoFar: number): string {
  return whatsappFirst(ladder) && resendsSoFar === 0 ? "Send by SMS instead" : "Resend code";
}

// ---- display -----------------------------------------------------------------------------

/**
 * `+975 17 12 34 56`. Accepts gotrue's stored form, which has no `+`. A number that is not a
 * Bhutan mobile is returned as it came (with a `+`), never re-grouped into something wrong.
 */
export function formatPhoneForDisplay(raw: string): string {
  const digits = raw.replace(/[^0-9]/g, "");
  const local = toLocal(digits);
  if (digits.startsWith(BHUTAN_CALLING_CODE) && local.length === 8 && local !== digits) {
    return `+${BHUTAN_CALLING_CODE} ${formatLocal(local)}`;
  }
  return raw.trim().startsWith("+") ? raw.trim() : `+${digits}`;
}

/**
 * True when the auth user has a **verified** mobile: a phone and `phone_confirmed_at`. The
 * same test as the app's `hasVerifiedPhone` and the server's `private.has_verified_phone`;
 * `profiles.phone` is client-writable and proves nothing, so it is never consulted.
 */
export function hasVerifiedPhone(
  user: { phone?: string | null; phone_confirmed_at?: string | null } | null | undefined,
): boolean {
  return !!user && (user.phone ?? "").trim() !== "" && !!user.phone_confirmed_at;
}

// ---- install id --------------------------------------------------------------------------

type KeyValueStore = Pick<Storage, "getItem" | "setItem">;

let memoryInstallId: string | null = null;

/**
 * A random id for this browser, kept in localStorage. The `otp-ticket` function caps tickets
 * per install (it stores only a hash). Storage can be refused — private mode, a locked-down
 * WebView — and then the id lives for this page load only, which is still enough to send.
 */
export function getInstallId(
  storage: KeyValueStore | null,
  make: () => string = () => crypto.randomUUID(),
): string {
  try {
    const existing = storage?.getItem(INSTALL_ID_KEY);
    if (existing) return existing;
    const fresh = make();
    if (storage) {
      storage.setItem(INSTALL_ID_KEY, fresh);
      return fresh;
    }
  } catch {
    // fall through to the in-memory id
  }
  if (!storage) return make();
  memoryInstallId ??= make();
  return memoryInstallId;
}

export function browserInstallId(): string {
  let storage: KeyValueStore | null = null;
  try {
    storage = typeof window === "undefined" ? null : window.localStorage;
  } catch {
    storage = null;
  }
  return getInstallId(storage);
}

// ---- the CAPTCHA ticket ------------------------------------------------------------------

/** A refused or unreachable `otp-ticket`; `message` is already the sentence to show. */
export class OtpTicketError extends Error {
  readonly status: number | null;
  constructor(message: string, status: number | null) {
    super(message);
    this.name = "OtpTicketError";
    this.status = status;
  }
}

/**
 * Trade a Turnstile token for a one-use ticket for `phone`. Resolves on 200; otherwise throws
 * an {@link OtpTicketError} carrying the contract's sentence: 429 is "too many" — or the daily
 * limit when its body says `"window": "day"` — and everything else — 400, 401, 503, a network
 * failure — is the CAPTCHA sentence.
 */
export async function requestOtpTicket(
  supabase: SupabaseClient,
  { phone, token, installId }: { phone: string; token: string; installId: string },
): Promise<void> {
  if (!token) throw new OtpTicketError(C_CAPTCHA, null);
  let status: number | null = null;
  let daily = false;
  try {
    const { error } = await supabase.functions.invoke("otp-ticket", {
      body: { phone, token, install_id: installId },
    });
    if (!error) return;
    const context = (error as { context?: { status?: unknown; json?: () => Promise<unknown> } }).context;
    status = typeof context?.status === "number" ? context.status : null;
    if (status === 429 && typeof context?.json === "function") {
      try {
        daily = ((await context.json()) as { window?: unknown } | null)?.window === "day";
      } catch {
        daily = false;
      }
    }
  } catch {
    status = null;
  }
  throw new OtpTicketError(status === 429 ? (daily ? C_DAILY_LIMIT : C_TOO_MANY) : C_CAPTCHA, status);
}

// ---- sending and checking codes ----------------------------------------------------------

export type PhoneSignUpRole = "customer" | "owner";

/**
 * Text a sign-in code, after getting the ticket for it.
 *
 * `createAccount` false is Sign in: an unknown number is refused (`otp_disabled`) rather than
 * quietly becoming a nameless account. True is Create account: gotrue creates the user at send
 * time, so the name and role ride along as metadata exactly as the app sends them and
 * `handle_new_user` provisions the same profile. For a number that already has an account
 * gotrue ignores the metadata and just signs in.
 */
export async function sendPhoneCode(
  supabase: SupabaseClient,
  {
    phone,
    captchaToken,
    installId,
    createAccount,
    fullName,
    role = "customer",
  }: {
    phone: string;
    captchaToken: string;
    installId: string;
    createAccount: boolean;
    fullName?: string;
    role?: PhoneSignUpRole;
  },
): Promise<void> {
  await requestOtpTicket(supabase, { phone, token: captchaToken, installId });
  const name = fullName?.trim();
  const { error } = await supabase.auth.signInWithOtp({
    phone,
    options: {
      shouldCreateUser: createAccount,
      data: createAccount ? { ...(name ? { full_name: name } : {}), role } : undefined,
    },
  });
  if (error) throw error;
}

/** Check a sign-in code. On success the session is stored and the caller routes by role. */
export async function verifyPhoneCode(
  supabase: SupabaseClient,
  phone: string,
  code: string,
  fullName?: string,
): Promise<void> {
  const { error } = await supabase.auth.verifyOtp({ phone, token: code, type: "sms" });
  if (error) throw error;
  await fillProfileName(supabase, fullName);
}

/**
 * Attach `phone` to the **current** user — a guest becoming real, or an email account adding
 * a mobile. gotrue texts a `phone_change` code. Same user id throughout, so the salon,
 * bookings, staff links and loyalty all stay. A number on another account fails here with
 * `phone_exists`, before any code is sent and without creating anything.
 */
export async function startPhoneVerification(
  supabase: SupabaseClient,
  {
    phone,
    captchaToken,
    installId,
    fullName,
  }: { phone: string; captchaToken: string; installId: string; fullName?: string },
): Promise<void> {
  await requestOtpTicket(supabase, { phone, token: captchaToken, installId });
  const name = fullName?.trim();
  const { error } = await supabase.auth.updateUser({
    phone,
    data: name ? { full_name: name } : undefined,
  });
  if (error) throw error;
}

/**
 * Confirm the `phone_change` code, then **refresh the session** and judge it by the claim —
 * the stale-JWT fix in `lib/auth.ts`: `verifyOtp` hands back a session, but trusting that
 * something updated the token is exactly what the old bug was.
 *
 * There is no email in this path, so a token that still says guest can only be
 * `sessionStale` (the wall offers Continue), never "check your email".
 */
export async function confirmPhoneVerification(
  supabase: SupabaseClient,
  phone: string,
  code: string,
  fullName?: string,
): Promise<GuestUpgrade> {
  const { error } = await supabase.auth.verifyOtp({ phone, token: code, type: "phone_change" });
  if (error) throw error;
  const outcome = await resumeUpgrade(supabase);
  await fillProfileName(supabase, fullName);
  return outcome;
}

/**
 * Write a name to the caller's profile only when it has none — never over a name they chose,
 * never onto an erased account (the fill-only rule of `20260902000004`). Advisory: the server
 * triggers fill it from the auth metadata anyway, so a failure costs nothing.
 */
async function fillProfileName(supabase: SupabaseClient, name?: string): Promise<void> {
  const n = name?.trim();
  if (!n) return;
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    await supabase
      .from("profiles")
      .update({ full_name: n, updated_at: new Date().toISOString() })
      .eq("id", user.id)
      .is("deleted_at", null)
      .or("full_name.is.null,full_name.eq.");
  } catch {
    // Belt only — see above.
  }
}

// ---- email, for existing accounts only ---------------------------------------------------

/** Email + password sign-in. There is no email sign-up any more (spec §5.1). */
export async function signInWithEmail(
  supabase: SupabaseClient,
  email: string,
  password: string,
): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw error;
}

/** "Forgot password?" — the email links to the web's reset page (`app/reset-password`). */
export async function sendPasswordReset(supabase: SupabaseClient, email: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: PASSWORD_RESET_REDIRECT,
  });
  if (error) throw error;
}

// ---- errors -----------------------------------------------------------------------------

function describe(error: unknown): string {
  if (typeof error === "object" && error !== null) {
    const e = error as { code?: unknown; message?: unknown; name?: unknown };
    return [e.code, e.name, e.message].filter((p) => typeof p === "string").join(" ").toLowerCase();
  }
  return String(error).toLowerCase();
}

/**
 * A failed send or check → the sentence to show. The app's `phoneAuthErrorMessage`, with the
 * 1.9.0 hook answers. Matches gotrue's codes as well as its messages, because messages get
 * reworded between releases and codes do not.
 *
 * **P14: nothing here may tell anybody to use email** because a code failed. The old "isn't
 * switched on yet — use email for now" is gone.
 *
 * `addingToAccount` is a signed-in account attaching a mobile (guest wall, add-a-phone, the
 * owner banner). There "sign in with it instead" is wrong — they are already signed in — so
 * `phone_exists` reads differently.
 */
export function phoneAuthErrorMessage(
  error: unknown,
  { verifying = false, addingToAccount = false }: { verifying?: boolean; addingToAccount?: boolean } = {},
): string {
  if (error instanceof OtpTicketError) return error.message;
  const s = describe(error);

  // The hook's no-ticket refusal (429 "Security check needed: …"): the ticket didn't arrive or
  // its 2 minutes ran out. Not a rate limit.
  if (s.includes("security check")) return C_CAPTCHA;

  // The provider tried and failed (incl. Wixly's empty wallet). Before the "error sending"
  // family below, which is the switched-off answer.
  if (s.includes("plan_limit_reached") || s.includes("error sending code")) return C_SEND_FAILED;
  if (
    s.includes("phone_provider_disabled") ||
    s.includes("unsupported phone provider") ||
    s.includes("phone logins are disabled") ||
    s.includes("phone signups are disabled") ||
    s.includes("sms_send_failed") ||
    s.includes("error sending sms") ||
    s.includes("sms provider")
  ) {
    return C_UNAVAILABLE;
  }
  if (s.includes("only bhutan mobile numbers")) return C_BAD_NUMBER;
  // Sign in (not Create account) with a number gotrue has never seen.
  if (
    s.includes("otp_disabled") ||
    s.includes("signups not allowed for otp") ||
    s.includes("signup_disabled")
  ) {
    return C_NO_ACCOUNT;
  }
  if (
    s.includes("phone_exists") ||
    (s.includes("phone") && s.includes("already") && s.includes("registered"))
  ) {
    return addingToAccount ? C_PHONE_TAKEN_ADDING : C_PHONE_TAKEN;
  }
  // Before the format check: gotrue's own wording here contains "invalid".
  if (
    s.includes("otp_expired") ||
    s.includes("token has expired") ||
    (s.includes("token") && s.includes("invalid"))
  ) {
    return C_WRONG_CODE;
  }
  if (
    s.includes("over_sms_send_rate_limit") ||
    s.includes("sms rate limit") ||
    s.includes("only request this after")
  ) {
    return C_COOLDOWN;
  }
  if (s.includes("rate limit") || s.includes("rate_limit") || s.includes("too many requests")) {
    return C_TOO_MANY;
  }
  if (s.includes("captcha")) return C_CAPTCHA;
  if (s.includes("phone") && (s.includes("invalid") || s.includes("format"))) return C_BAD_NUMBER;
  if (
    s.includes("network") ||
    s.includes("socket") ||
    s.includes("timed out") ||
    s.includes("failed to fetch") ||
    s.includes("fetch failed") ||
    s.includes("load failed")
  ) {
    return C_NETWORK;
  }
  return verifying
    ? "Couldn't check that code. Please try again."
    : "Couldn't send a code to that number. Please try again.";
}

/**
 * "Forgot password?" failures. A rate limit or the network says so; anything else means the
 * email didn't go out — gotrue's 500 "Error sending recovery email" when its mailer fails, or
 * the built-in mailer's 400 `email_address_invalid` for an address it won't send to — and
 * "Something went wrong" would leave the person guessing. The app says the same.
 */
export function passwordResetErrorMessage(error: unknown): string {
  const s = describe(error);
  if (s.includes("rate limit") || s.includes("rate_limit") || s.includes("too many requests")) {
    return C_TOO_MANY;
  }
  if (
    s.includes("network") ||
    s.includes("failed to fetch") ||
    s.includes("fetch failed") ||
    s.includes("load failed")
  ) {
    return C_NETWORK;
  }
  return C_RESET_EMAIL_FAILED;
}
