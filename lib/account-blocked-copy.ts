import { brand } from "./marketing/content";

/** See `lib/account-copy.ts`: no account copy may assume an email address. */

/**
 * `/account/blocked` — what a deleted, suspended or unreadable account is told.
 *
 * Deletion is permanent and suspension is not, so they must not share a sentence. The salon is
 * not the right place to appeal to either — the operator is.
 */
export const BLOCKED_COPY = {
  deleted: {
    title: "This account has been deleted",
    body: "You can't sign in to it any more, and your bookings, saved salons and messages are no longer available here.",
    detail:
      "Some records are kept for a period where the law requires it — a completed booking a salon needs for its own accounts, for example.",
  },
  suspended: {
    title: "This account is suspended",
    body: "You can't book, message, order or join a queue while a suspension is in place.",
    // Not "reply to the email you received": a phone-only account never received one.
    detail: `If you think this is a mistake, contact Tho support at ${brand.supportEmail}.`,
  },
  unavailable: {
    title: "We couldn't load your account",
    body: "You're signed in, but we can't read your account details — so we've stopped rather than guess what you can do.",
    detail: "Signing out and back in usually clears it. If it keeps happening, let us know.",
  },
} as const;
