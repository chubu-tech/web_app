import type { SupabaseClient } from "@supabase/supabase-js";
import { newPasswordError } from "./credentials";

/**
 * The reset-password page: "Forgot password?" sends `resetPasswordForEmail`, and the link in
 * that email lands on `app/(auth)/reset-password`.
 *
 * ## Three shapes of link, because three clients can ask
 *
 * - `?token_hash=…&type=recovery` — when the Reset Password email template builds the link
 *   itself. **The only shape that works whatever device asked for it**, and the one to set up
 *   (template in `docs/auth-emails.md`).
 * - `?code=…` — the default template with a PKCE client. Works only in the browser that asked:
 *   the code verifier lives there. A reset requested in the app and opened here cannot be
 *   exchanged, and reads as expired.
 * - `#access_token=…&refresh_token=…` — the default template with an implicit-flow client.
 *
 * Supabase reports a used or stale link as `error=…` / `error_description=…`.
 */

export const PASSWORD_CHANGED = "Password changed — sign in in the app or here";
export const LINK_EXPIRED = "This link has expired";

export type RecoveryLink =
  | { kind: "token_hash"; tokenHash: string }
  | { kind: "code"; code: string }
  | { kind: "tokens"; accessToken: string; refreshToken: string }
  | { kind: "error" }
  | { kind: "none" };

export function readRecoveryLink({ search, hash }: { search: string; hash: string }): RecoveryLink {
  const query = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const fragment = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
  const has = (k: string) => query.has(k) || fragment.has(k);

  if (has("error") || has("error_code") || has("error_description")) return { kind: "error" };

  const tokenHash = query.get("token_hash");
  if (tokenHash) return { kind: "token_hash", tokenHash };

  const code = query.get("code");
  if (code) return { kind: "code", code };

  const accessToken = fragment.get("access_token");
  const refreshToken = fragment.get("refresh_token");
  if (accessToken && refreshToken) return { kind: "tokens", accessToken, refreshToken };

  return { kind: "none" };
}

/**
 * Turn the link into a session that may change the password. False means "This link has
 * expired" — whatever the reason, the fix is the same: ask for a new one.
 */
export async function establishRecoverySession(
  supabase: SupabaseClient,
  link: RecoveryLink,
): Promise<boolean> {
  try {
    switch (link.kind) {
      case "token_hash": {
        const { data, error } = await supabase.auth.verifyOtp({
          token_hash: link.tokenHash,
          type: "recovery",
        });
        return !error && !!data.session;
      }
      case "code": {
        // The browser client exchanges a `?code=` by itself when it starts (detectSessionInUrl);
        // a second exchange of the same code would fail. Use its session if it made one.
        const { data: existing } = await supabase.auth.getSession();
        if (existing.session) return true;
        const { data, error } = await supabase.auth.exchangeCodeForSession(link.code);
        return !error && !!data.session;
      }
      case "tokens": {
        const { data, error } = await supabase.auth.setSession({
          access_token: link.accessToken,
          refresh_token: link.refreshToken,
        });
        return !error && !!data.session;
      }
      default:
        return false;
    }
  } catch {
    return false;
  }
}

/** Per-field problems with the new password: the sign-up rule, then the match. */
export function resetPasswordProblems(
  password: string,
  confirm: string,
): { password: string | null; confirm: string | null } {
  const p = newPasswordError(password);
  if (p) return { password: p, confirm: null };
  return { password: null, confirm: password === confirm ? null : "The two passwords don't match." };
}

/**
 * Set the new password, then sign this browser out of the recovery session — the page says
 * "sign in in the app or here", and that should be literally true.
 */
export async function setNewPassword(supabase: SupabaseClient, password: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw error;
  await supabase.auth.signOut({ scope: "local" });
}

/** Email a reset link. Supabase answers the same whether or not the address has an account. */
export async function sendPasswordReset(supabase: SupabaseClient, email: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${window.location.origin}/reset-password`,
  });
  if (error) throw error;
}
