import type { SupabaseClient } from "@supabase/supabase-js";
import type { Role } from "./auth";
import { formatPhoneForDisplay, hasVerifiedPhone } from "./phone-auth";

/**
 * Asking an email account to add a mobile (spec 2026-12-23 §5.3).
 *
 * | Who | What | Dismiss |
 * |---|---|---|
 * | Customer without a verified phone | a sheet, "Add your mobile number" | "Not now" → `mark_phone_prompted()`; asked again after 7 days (D22) |
 * | Owner or staff without one | a banner on their shell until verified | never; never blocks |
 *
 * `profiles.phone_prompted_at` is shared with the app, so a dismissal on either counts on both.
 * "Verified" is the auth user's own record — a phone **and** `phone_confirmed_at` — never
 * `profiles.phone`, which the client can write.
 */

export const PHONE_REASK_DAYS = 7;

type PhoneUser = { phone?: string | null; phone_confirmed_at?: string | null } | null | undefined;

/**
 * Whether to show the customer's sheet now. `promptedAt` is `"unknown"` when it could not be
 * read — most likely the column isn't on this database yet — and then the answer is no: a
 * "Not now" that can't be recorded would bring the sheet back on every page.
 */
export function shouldAskForPhone({
  role,
  user,
  promptedAt,
  now = new Date(),
}: {
  role: Role;
  user: PhoneUser;
  promptedAt: Date | null | "unknown";
  now?: Date;
}): boolean {
  if (role !== "customer") return false;
  if (hasVerifiedPhone(user)) return false;
  if (promptedAt === "unknown") return false;
  if (promptedAt == null) return true;
  return now.getTime() - promptedAt.getTime() >= PHONE_REASK_DAYS * 86_400_000;
}

/** The owner / staff banner: shown until the account has a verified mobile. */
export function phoneBannerShown(user: PhoneUser): boolean {
  return !hasVerifiedPhone(user);
}

/** The verified number as `+975 17 12 34 56`, or null. gotrue stores it without the `+`. */
export function verifiedPhoneOf(user: PhoneUser): string | null {
  return hasVerifiedPhone(user) ? formatPhoneForDisplay(user!.phone!) : null;
}

/**
 * The verified number as E.164 (`+97517123456`), or null — what a new salon's phone defaults
 * to (QA Q2). An owner who signed up with their phone is never sent through a verify step, so
 * the default can't wait for one.
 */
export function verifiedPhoneE164(user: PhoneUser): string | null {
  if (!hasVerifiedPhone(user)) return null;
  return `+${user!.phone!.replace(/[^0-9]/g, "")}`;
}

export async function fetchPhonePromptedAt(
  supabase: SupabaseClient,
  userId: string,
): Promise<Date | null | "unknown"> {
  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("phone_prompted_at")
      .eq("id", userId)
      .maybeSingle();
    if (error || !data) return "unknown";
    const raw = (data as { phone_prompted_at?: unknown }).phone_prompted_at;
    return typeof raw === "string" ? new Date(raw) : null;
  } catch {
    return "unknown";
  }
}

/** "Not now". Best-effort: a failed write must never keep anyone in the sheet. */
export async function markPhonePrompted(supabase: SupabaseClient): Promise<void> {
  try {
    await supabase.rpc("mark_phone_prompted");
  } catch {
    // The sheet closes either way.
  }
}
