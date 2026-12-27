import type { SupabaseClient } from "@supabase/supabase-js";
import { friendlyAuthError, resumeUpgrade, type GuestUpgrade } from "./auth";

/**
 * Proving an email address with the code Supabase mails to it ("Confirm email" on).
 *
 * A typed code rather than only a link, because the link opens wherever the inbox is — often
 * another browser — and signs in *there*, leaving the page that is waiting still signed out.
 * The email carries both (`docs/auth-emails.md`); `/auth/confirm` is where the link lands.
 *
 * ## Two kinds of code
 *
 * - **`signup`** — a new account from the sign-up form.
 * - **`email_change`** — a guest upgrading. The anonymous user already exists, so to Supabase
 *   this is an existing user gaining an address, and it mails the "Change email" template.
 *
 * With "Confirm email" off neither is ever sent: sign-up returns a session and the guest is
 * upgraded on the spot, so none of this runs.
 */

/** Supabase lets a project choose 6 to 10 digits, so both are accepted. */
export const EMAIL_CODE_MIN = 6;
export const EMAIL_CODE_MAX = 10;
/** Supabase refuses a second email to the same address inside 60 seconds. */
export const EMAIL_RESEND_SECONDS = 60;

export const EMAIL_TAKEN = "That email already has an account. Sign in instead.";
export const EMAIL_CODE_WRONG =
  "That code is wrong or has expired. Check it, or send a new one.";
export const EMAIL_SEND_FAILED =
  "We couldn't send the email right now. Please try again later.";

/** Why `raw` cannot be a code, or `null` if it can. */
export function emailCodeError(raw: string): string | null {
  const code = raw.trim();
  if (code.length === 0) return "Enter the code from the email.";
  if (!/^\d+$/.test(code) || code.length < EMAIL_CODE_MIN || code.length > EMAIL_CODE_MAX) {
    return "Enter the whole code from the email.";
  }
  return null;
}

function text(error: unknown): string {
  if (typeof error !== "object" || error === null) return String(error).toLowerCase();
  const e = error as { message?: unknown; code?: unknown };
  return `${String(e.message ?? "")} ${String(e.code ?? "")}`.toLowerCase();
}

/** Sign-in refused only because the address was never proved. The password was right. */
export function isEmailNotConfirmed(error: unknown): boolean {
  const s = text(error);
  return s.includes("email not confirmed") || s.includes("email_not_confirmed");
}

/**
 * Supabase's "one email a minute": a code went out moments ago. Read from the message, because
 * the hourly cap — where nothing went out — shares its error code and status.
 */
export function isEmailSentRecently(error: unknown): boolean {
  return text(error).includes("for security purposes");
}

function isSamePassword(error: unknown): boolean {
  const s = text(error);
  return s.includes("same_password") || s.includes("should be different from the old");
}

/** A failure while checking or sending a code, as a sentence. */
export function emailVerificationMessage(error: unknown): string {
  const s = text(error);
  if (isEmailSentRecently(error)) {
    return "An email went out moments ago. Wait a minute before asking for another.";
  }
  if (s.includes("otp_expired") || s.includes("token has expired")) return EMAIL_CODE_WRONG;
  return friendlyAuthError(error);
}

/**
 * With "Confirm email" on, signing up with an address that is already taken is **not an
 * error**: Supabase answers with a made-up user that has no identities, and mails nothing.
 * Without this check the person would wait for a code that is never coming.
 */
export function isTakenSignUp(data: {
  user: { identities?: unknown[] | null } | null;
  session: unknown;
}): boolean {
  return !data.session && data.user?.identities != null && data.user.identities.length === 0;
}

/**
 * Check a sign-up code; the browser is signed in when this returns.
 *
 * **`newPassword` is set again afterwards, and that is a security fix, not belt and braces.**
 * A second sign-up for an unverified address keeps the *first* attempt's password. Without
 * this, somebody could pre-register another person's email, wait for them to sign up and
 * verify it, and then walk in with the password they chose. Pass `undefined` when the person
 * came from sign-in: their password has just been checked.
 *
 * A failed code is tried as a sign-in when the password is known, because following the link
 * in the email spends the code: the account is verified, and "wrong code" would be untrue.
 */
export async function verifySignUpEmail(
  supabase: SupabaseClient,
  input: { email: string; code: string; password: string; newPassword: boolean },
): Promise<void> {
  const email = input.email.trim();
  const { error } = await supabase.auth.verifyOtp({
    email,
    token: input.code.trim(),
    type: "signup",
  });
  if (error) {
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password: input.password,
    });
    if (signInError) throw error;
    return;
  }
  if (!input.newPassword) return;
  const { error: passwordError } = await supabase.auth.updateUser({ password: input.password });
  if (passwordError && !isSamePassword(passwordError)) throw passwordError;
}

export async function resendSignUpEmail(supabase: SupabaseClient, email: string): Promise<void> {
  const { error } = await supabase.auth.resend({ type: "signup", email: email.trim() });
  if (error) throw error;
}

/**
 * Check a guest's code and say what the session can do now.
 *
 * `verifyOtp` returns a new session, but the outcome is still judged by {@link resumeUpgrade}
 * from a refreshed token — trusting that something had updated the token is what the
 * stale-session bug was. That also covers a guest who followed the link in this browser.
 */
export async function verifyGuestEmail(
  supabase: SupabaseClient,
  input: { email: string; code: string; fullName: string },
): Promise<GuestUpgrade> {
  const { data, error } = await supabase.auth.verifyOtp({
    email: input.email.trim(),
    token: input.code.trim(),
    type: "email_change",
  });
  const outcome = await resumeUpgrade(supabase);
  if (error && outcome !== "ready") throw error;
  if (outcome === "ready" && data.user && input.fullName.trim()) {
    // Best effort: `handle_user_meta_update` fills a blank name from the metadata anyway.
    await supabase
      .from("profiles")
      .update({ full_name: input.fullName.trim() })
      .eq("id", data.user.id);
  }
  // The address is proved, so a token that still says guest is a refresh problem.
  return outcome === "ready" ? "ready" : "sessionStale";
}

/**
 * Send a guest another code. **Not `auth.resend`**: that looks the user up by their current
 * address, which a guest does not have yet, and answers 200 having sent nothing.
 */
export async function resendGuestEmail(supabase: SupabaseClient, email: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ email: email.trim() });
  if (error) throw error;
}
