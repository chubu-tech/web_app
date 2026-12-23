import { asSentence, errorCode } from "./booking-errors";

/**
 * Turning a queue RPC's rejection into a sentence.
 *
 * **The same code does not mean the same thing in both RPCs.** `P0004` is
 * "scan the shop's QR" from `join_queue` and "you're outside the check-in window"
 * from `check_in_booking` — two unrelated facts sharing one code, because the window
 * needed a code and `P0001` was already taken by the plan gate. So the map is keyed
 * by **(RPC, code)**, not by code alone: a single shared table would have to pick one
 * of the two meanings and be wrong half the time.
 *
 * Codes as raised in `../tho/supabase/migrations/20260801000002_queue_settings.sql`,
 * `20260731000002_queue_checkin_window_and_locking.sql` and
 * `20260801000004_guest_and_booking_guards.sql`.
 */

export const QUEUE_ERROR = {
  /** No session at all. */
  unauthenticated: "28000",
  /**
   * The owner switched the queue off — `queue_enabled` is false.
   *
   * **This used to have two meanings and now has one.** `20260902000003` removed the
   * plan gate from `join_queue`, so P0001 can no longer mean "not on this tier". Do not
   * reintroduce the ambiguity in the copy: pointing an owner at a plan they already have
   * would send them to buy something twice.
   */
  noQueue: "P0001",
  /** Already holding a place in *this* shop's line. Not an error — a redirect. */
  alreadyInLine: "P0003",
  /** `join_queue`: qr_only and this wasn't a scan. `check_in_booking`: outside the window. */
  refusedP0004: "P0004",
  /** A guest tried to commit — `private.is_real_user()` refused. */
  guestRefused: "P0010",

  /* --- the step-out rework, `20260902000005` --------------------------------- */

  /**
   * `set_queue_deferral`: you can only step out while **waiting**.
   *
   * Reachable by racing your own screen — the barber calls you between the poll that drew
   * the button and the tap on it. So the copy says what happened, not what you did wrong.
   */
  notWaiting: "P0018",
  /** `serve_entry`: that entry is no longer waiting — somebody else took it, or it left. */
  entryNotWaiting: "P0019",
  /** `serve_entry`: that barber is already with someone. */
  barberBusy: "P0020",

  /* --- the fixed day, `20261211000001` (release 1.8.0) ----------------------- */

  /**
   * `join_queue`: the walk around today's bookings, breaks and working hours
   * can't finish this cut before midnight. For a customer that is final — book
   * for tomorrow; a business member may add them anyway (`join_queue_anyway`).
   */
  fullToday: "P0041",
} as const;

/** True when `join_queue` said the shop can't fit this cut in today. */
export function isFullToday(error: unknown): boolean {
  return errorCode(error) === QUEUE_ERROR.fullToday;
}

/**
 * True when the customer already holds a place here.
 *
 * The caller's job is to **send them to their position**, not to show a message:
 * re-scanning the shop's QR while waiting is a "where am I?" gesture, not a second
 * join attempt. The app's older screen showed an error for this and it was wrong.
 */
export function isAlreadyInLine(error: unknown): boolean {
  return errorCode(error) === QUEUE_ERROR.alreadyInLine;
}

/** True when a `qr_only` salon refused a join that didn't come through its QR. */
export function needsScan(error: unknown): boolean {
  return errorCode(error) === QUEUE_ERROR.refusedP0004;
}

/** What to show for a failed `join_queue`. */
export function joinQueueErrorMessage(error: unknown): string {
  const code = errorCode(error);
  switch (code) {
    case QUEUE_ERROR.guestRefused:
      // Reaching this means the wall was bypassed — say what to do, rather than
      // dressing a guard up as a server fault.
      return "Create an account to join the queue.";
    case QUEUE_ERROR.refusedP0004:
      // Actionable, and fixable by the customer themselves at the counter — so it
      // must not read like the unavailable case below.
      return "Scan the shop's QR at the counter to join this queue.";
    case QUEUE_ERROR.noQueue:
      return "This shop isn't running a queue.";
    case QUEUE_ERROR.fullToday:
      return "Fully booked today — book for tomorrow.";
    case QUEUE_ERROR.unauthenticated:
      return "Please sign in and try again.";
    default:
      return "Couldn't join the queue. Please try again.";
  }
}

/**
 * What to show for a failed `check_in_booking`.
 *
 * `P0004` is passed through rather than flattened: the server's own message names
 * *too early* ("check-in opens 2 hours before your appointment") versus *too old*,
 * and that distinction is the only actionable part of the refusal.
 */
export function checkInErrorMessage(error: unknown): string {
  const code = errorCode(error);
  const message =
    typeof error === "object" && error !== null
      ? ((error as { message?: string }).message ?? "")
      : "";
  switch (code) {
    case QUEUE_ERROR.noQueue:
      return "This shop isn't running a queue.";
    case QUEUE_ERROR.refusedP0004:
      return message ? asSentence(message) : "You can't check in for this booking yet.";
    case QUEUE_ERROR.unauthenticated:
      return "Please sign in and try again.";
    default:
      return "Couldn't check in.";
  }
}

/** `leave_queue` has one interesting failure — someone was called while they tapped. */
export function leaveQueueErrorMessage(): string {
  return "Couldn't leave the queue.";
}

/**
 * What to show when a step-out, or coming back, is refused.
 *
 * Both directions go through `set_queue_deferral` — minutes to hold, `0` to clear — so both
 * refusals arrive here and the caller says which way it was going. `P0018` is the live one:
 * the barber called you in the gap between the poll that drew the button and your tap on
 * it, which is nobody's mistake and is worth saying plainly.
 */
export function queueDeferralErrorMessage(error: unknown, going: "out" | "back"): string {
  switch (errorCode(error)) {
    case QUEUE_ERROR.notWaiting:
      // The same sentence either way, deliberately: whichever direction they were going,
      // the fact that matters is that their turn has arrived and they should stop reading
      // the screen and walk over.
      return "You've already been called — head to the counter.";
    case QUEUE_ERROR.unauthenticated:
      return "Please sign in and try again.";
    default:
      return going === "out"
        ? "Couldn't hold your place."
        : "Couldn't put you back in line.";
  }
}

/**
 * What to show when starting a service on a named barber is refused.
 *
 * Both codes are races between two people at the same counter, which is exactly the shape
 * a busy shop produces — so neither reads as an error the owner caused.
 */
export function serveEntryErrorMessage(error: unknown): string {
  switch (errorCode(error)) {
    case QUEUE_ERROR.entryNotWaiting:
      return "That customer is no longer waiting.";
    case QUEUE_ERROR.barberBusy:
      return "That barber is already with someone.";
    case QUEUE_ERROR.unauthenticated:
      return "You have been signed out. Sign in again to finish this.";
    default:
      return "Couldn't start that service.";
  }
}
