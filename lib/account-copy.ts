/**
 * Account copy that used to assume every account had an email address. Since 1.9.0 most new
 * accounts have only a mobile number (spec 2026-12-23 §5.6, findings 8 and 9), so none of these
 * may send anybody to "your email". Kept here, out of the page and the sheet, so the wording
 * can be tested.
 *
 * The blocked page's copy is in `lib/account-blocked-copy.ts`, apart from this, because it
 * reads `brand` and this file is imported by a client component.
 */

/**
 * The first "What is removed" line of the delete-account sheet. A compliance surface — see
 * `components/auth/delete-account.tsx` — so it says exactly what goes and what is freed.
 */
export const DELETE_ACCOUNT_REMOVED_PROFILE =
  "Your profile and sign-in — your name, mobile number, email if you had one, and photo. The number or email becomes free to use again";
