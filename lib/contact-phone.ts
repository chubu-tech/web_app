import type { SupabaseClient } from "@supabase/supabase-js";
import { toE164 } from "./bhutan-phone";

/**
 * The mobile number asked for at registration. **A contact number, not a sign-in**: it is not
 * verified, and it goes on `profiles.phone`, which is where a salon reads it on a booking.
 *
 * It travels as auth metadata under this key because a new account has no session until its
 * email is verified, and that may happen in another browser. {@link saveContactPhone} then
 * moves it to the profile the first time the person lands signed in. The app uses the same key.
 */
export const CONTACT_PHONE_KEY = "contact_phone";

/**
 * Put the registration number on the caller's profile **if it has none**.
 *
 * `typed` is what this page's form holds and wins over the metadata, because a second sign-up
 * for an unverified address keeps the first attempt's metadata. Never throws: the account is
 * made, the metadata keeps the number, and the next sign-in tries again.
 */
export async function saveContactPhone(supabase: SupabaseClient, typed?: string): Promise<void> {
  try {
    const { data } = await supabase.auth.getUser();
    const user = data.user;
    if (!user || user.is_anonymous) return;
    const phone = toE164(typed || String(user.user_metadata?.[CONTACT_PHONE_KEY] ?? ""));
    if (!phone) return;
    await supabase
      .from("profiles")
      .update({ phone })
      .eq("id", user.id)
      .or("phone.is.null,phone.eq.");
  } catch {
    // Retried on the next sign-in.
  }
}
