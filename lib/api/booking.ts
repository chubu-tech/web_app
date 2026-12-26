import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Booking,
  BookingSource,
  Payment,
  PaymentKind,
  PaymentMethod,
  Slot,
} from "../types/booking";
import type { Hairstyle } from "../types/salon";
import { ensureGuestSession } from "../auth";
import { toBooking, toHairstyle, toPayment, toSlot } from "./mappers";
import { oneRow } from "./one-row";

/**
 * Booking reads and writes, ported from the booking section of
 * `tho/app/lib/data/api.dart`.
 *
 * **Every write is an RPC.** `create_booking`, `cancel_booking` and
 * `reschedule_booking` authorise the caller themselves and enforce the guards; the
 * only direct table write here is `booking_attachments`, which the app also writes
 * directly and whose RLS policy allows exactly the booking's own customer.
 */

/**
 * The embeds every booking read shares, so a list and a single row map identically.
 *
 * Exported because the owner console's day read (`./owner.ts`) joined that set in 3a:
 * one string means the customer's booking and the salon's view of the same booking can
 * never render from different columns. It already embeds the **customer's** name, phone
 * and avatar — present since Phase 1 and rendered nowhere until the owner needed them.
 */
// `plan` is on the embed so the reminder toggle can be hidden where reminders are never
// enqueued: `private.enqueue_booking_reminders` returns early below growth, so on a Basic
// salon the switch would save a real preference against something that will never fire.
export const BOOKING_SELECT =
  "*, businesses(name, address_text, cover_url, plan), staff_members(display_name), " +
  "customer:profiles!bookings_customer_profile_id_fkey(full_name, avatar_url, phone), " +
  "booking_items(service_id, service_name, duration_minutes, price), " +
  "booking_attachments(url)";

/**
 * Bookable slots for one staff member on a range.
 *
 * `compute_availability` takes a fifth argument, `p_slot_step_minutes`, which
 * defaults to 15. It is **not overloaded**, so omitting it is safe — unlike
 * `join_queue`, where two candidates exist and PostgREST cannot choose.
 */
export async function fetchAvailability(
  supabase: SupabaseClient,
  {
    staffId,
    serviceIds,
    from,
    to,
  }: { staffId: string; serviceIds: string[]; from: Date; to: Date },
): Promise<Slot[]> {
  // `compute_availability` is `authenticated` only (revoked from anon in
  // `20260926000011`), so a visitor with no session got "Couldn't load times" and could
  // never book. Picking a time is the first thing in the flow that needs an identity, so
  // this is where the guest session starts — lazily, as `ensureGuestSession` asks.
  // `getSession` reads local storage only, so a signed-in visitor pays no round trip.
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) await ensureGuestSession(supabase);

  const { data, error } = await supabase.rpc("compute_availability", {
    p_staff_member_id: staffId,
    p_service_ids: serviceIds,
    p_from: from.toISOString(),
    p_to: to.toISOString(),
  });
  if (error) throw error;
  return ((data ?? []) as Record<string, unknown>[]).map(toSlot);
}

/**
 * Create a booking.
 *
 * **The idempotency key is the caller's to own.** `create_booking` catches its own
 * unique violation and returns the booking that key already made, so a retry with the
 * *same* key is safe and a retry with a *fresh* key is a second booking. Generate one
 * per confirm attempt and hold it across retries.
 *
 * The call sites hold it in a ref cleared only on success — `booking-wizard.tsx` and
 * `walk-in-form.tsx`. (This used to point at a `useIdempotencyKey` hook, which has never
 * existed in this repo.)
 */
export async function createBooking(
  supabase: SupabaseClient,
  {
    idempotencyKey,
    businessId,
    staffId,
    serviceIds,
    start,
    customerNote,
    source = "app",
    customerName,
    customerPhone,
  }: {
    idempotencyKey: string;
    businessId: string;
    staffId: string;
    serviceIds: string[];
    start: Date;
    customerNote?: string | null;
    /**
     * `"app"` is a customer booking themselves. `"walk_in"` is a salon member booking
     * someone at the counter, and the server refuses it from anyone who is not one:
     * *"only business staff can create walk-in/admin bookings"*.
     *
     * It changes more than a label. For a non-`app` source the RPC **skips
     * `is_bookable_window`**, so a salon can book outside its own opening hours for
     * someone standing in front of them; and the one-per-day and overlap guards
     * (`P0011`/`P0012`) do not apply to a member. The `bookings_no_overlap` exclusion
     * constraint still does, so a double-booked stylist is still refused with `23P01`.
     */
    source?: BookingSource;
    /** Who they are, when there is no account to link — walk-ins only. */
    customerName?: string | null;
    customerPhone?: string | null;
  },
): Promise<Booking> {
  const { data, error } = await supabase.rpc("create_booking", {
    p_idempotency_key: idempotencyKey,
    p_business_id: businessId,
    p_staff_member_id: staffId,
    p_service_ids: serviceIds,
    p_start_ts: start.toISOString(),
    p_source: source,
    // Always null: a customer books themselves, and the owner's walk-in has no account to
    // book on behalf of. `create_booking` does allow a member to name a customer profile —
    // that is a "book this regular in" feature, and it belongs with the client book in 3c.
    p_customer_profile_id: null,
    p_customer_note: customerNote ?? null,
    p_customer_name: customerName ?? null,
    p_customer_phone: customerPhone ?? null,
  });
  if (error) throw error;
  return toBooking(oneRow(data, "create_booking"));
}

export async function cancelBooking(
  supabase: SupabaseClient,
  bookingId: string,
  reason = "customer cancelled",
): Promise<void> {
  const { error } = await supabase.rpc("cancel_booking", {
    p_booking_id: bookingId,
    p_reason: reason,
  });
  if (error) throw error;
}

/**
 * Switch a booking's automatic reminders on or off.
 *
 * **`p_enabled` is the inverse of the stored column.** `set_booking_reminders` does
 * `reminders_muted = not p_enabled` — it takes what the customer sees, not what the row
 * holds. Passing the column value straight through is the one silent bug available here:
 * it would compile, run, and mean the opposite.
 *
 * Customer-only. It raises `42501` for a stranger's booking **and** for a walk-in, whose
 * `customer_profile_id` is null so there is nobody to ask — which is why the toggle is
 * absent rather than present-and-doomed on a walk-in.
 *
 * Enabling also re-enqueues, but only while `pending`/`confirmed`, and only for a growth or
 * pro salon; disabling cancels the pending `booking_reminder` rows. All of that is the
 * RPC's, not ours — do not try to mirror it here.
 */
export async function setBookingReminders(
  supabase: SupabaseClient,
  bookingId: string,
  enabled: boolean,
): Promise<void> {
  const { error } = await supabase.rpc("set_booking_reminders", {
    p_booking: bookingId,
    p_enabled: enabled,
  });
  if (error) throw error;
}

/**
 * Move a booking to a new time, same staff and services.
 *
 * `reschedule_booking` has a third parameter, `p_new_staff_member_id`, which defaults
 * to null (keep the current staff). Passed explicitly rather than omitted, so the
 * intent is on the page instead of in a default someone has to go and look up.
 */
export async function rescheduleBooking(
  supabase: SupabaseClient,
  bookingId: string,
  newStart: Date,
): Promise<Booking> {
  const { data, error } = await supabase.rpc("reschedule_booking", {
    p_booking_id: bookingId,
    p_new_start_ts: newStart.toISOString(),
    p_new_staff_member_id: null,
  });
  if (error) throw error;
  return toBooking(oneRow(data, "reschedule_booking"));
}

/**
 * The caller's own bookings as a **customer**, newest first.
 *
 * **The `customer_profile_id` filter is not redundant, and leaving it to RLS was a
 * bug.** `bookings_select` is
 * `customer_profile_id = auth.uid() OR private.is_business_member(business_id)`, so for
 * a salon owner or staff member an unfiltered read returns *their salon's* bookings —
 * every customer's name and phone — under a heading that says "My bookings". On live
 * data the seeded owner saw 78 rows that were not theirs. It went unnoticed because
 * nothing routed an owner here until 3a.
 *
 * Third time this correction has been needed: `fetchMyConversations` and
 * `fetchMyActiveEntries` both carry the same explicit filter for the same reason.
 * **An OR-matched policy is never a scope.** The owner's own view of the salon's
 * bookings is `fetchBusinessBookings` in `./owner.ts`, which asks for it deliberately.
 */
export async function fetchMyBookings(
  supabase: SupabaseClient,
  userId: string,
): Promise<Booking[]> {
  const { data, error } = await supabase
    .from("bookings")
    .select(BOOKING_SELECT)
    .eq("customer_profile_id", userId)
    .order("start_ts", { ascending: false });
  if (error) throw error;
  return ((data ?? []) as unknown as Record<string, unknown>[]).map(toBooking);
}

export async function fetchBookingById(
  supabase: SupabaseClient,
  id: string,
): Promise<Booking | null> {
  const { data } = await supabase
    .from("bookings")
    .select(BOOKING_SELECT)
    .eq("id", id)
    .maybeSingle();
  return data ? toBooking(data as unknown as Record<string, unknown>) : null;
}

/**
 * What has been recorded against a booking — **through `booking_payments`, not the table.**
 *
 * This was a direct `from("payments")` read, and `payments_select_owner` is the *only* policy on
 * that table: `private.is_business_owner(business_id)`. So it worked for the salon and returned
 * an empty array for **the customer looking at their own receipt** — silently, because a plain
 * destructure of `data` drops `error` and RLS returns no rows rather than raising. Measured: the
 * receipt's payments block never rendered for the person who had paid, and the fallback line
 * *"Pay at the salon."* stood in for a deposit they had actually handed over.
 *
 * That is the defect `20260807000033` exists to fix, and its comment says why it is not
 * cosmetic: a salon takes a Nu 500 deposit, the customer has no record of it anywhere, and later
 * the owner is shown "deposit retained as no-show cover" against money the customer cannot prove
 * they paid. The RPC authorises **the salon that took the money or the person who paid it, and
 * nobody else** — so one call serves both sides and the ledger stops being owner-only.
 *
 * `total_paid` travels in the row and is ignored — but **not for the reason this comment used to
 * give.** It claimed the column "counts a refund as positive, so it disagrees with
 * `outstandingNu`". The opposite was true: `sum(amount_nu) over ()` is correct, because
 * `record_payment` stores a refund negative, and it was `outstandingNu` that disagreed by
 * negating an already-negative figure. That bug shipped for three slices behind this sentence
 * and surfaced the moment a writer existed to produce a refund row.
 *
 * It stays ignored because it is a window function repeated on every row, so a caller that used
 * it would have to trust all rows arrived — a `.slice()` or a filter anywhere upstream would
 * silently keep the full total. Summing the rows in hand cannot drift from the rows in hand.
 *
 * `28000` for no session and `42501` for somebody else's booking are the RPC's own refusals; both
 * reach the caller, which is why every call site wraps this in a `catch` that costs the block
 * rather than the page.
 */
export async function fetchBookingPayments(
  supabase: SupabaseClient,
  bookingId: string,
): Promise<Payment[]> {
  const { data, error } = await supabase.rpc("booking_payments", {
    p_booking: bookingId,
  });
  if (error) throw error;
  return ((data ?? []) as Record<string, unknown>[]).map(toPayment);
}

/**
 * Record a payment against a booking — `record_payment`, and the **only owner write in the
 * app that had no web equivalent**.
 *
 * Skipped through three earlier slices on a reason that has since expired: it is Pro-gated,
 * and no live salon was on Pro, so the editable branch was unreachable and anything built
 * here would have been untestable code. Norzin Salon & Spa is `pro` now, which makes this the
 * one place the RPC succeeds — and the sixteen other salons are what keeps the refusal path
 * the majority case.
 *
 * ## A refund is a negative amount, and that is the caller's job
 *
 * The table stores one signed `amount_nu` rather than a kind-plus-sign pair, so
 * `summarizePayments` and `outstandingNu` net a refund out by plain addition. `p_amount` is
 * therefore **negated here when the kind is `refund`** — the sheet collects a positive number,
 * because asking somebody to type a minus sign to give money back is a trap. Sending a
 * positive refund would compile, run, and increase what the customer appears to have paid.
 *
 * ## Everything it refuses, and why none of it is mapped specially
 *
 * Read off the live function body rather than the migration: owner-only (`42501`), `pro`-only
 * (`P0001 'payments require Pro'`), non-zero amount, `method` in
 * `cash|mbob|bank_transfer|other`, `kind` in `deposit|balance|full|refund`, and the booking
 * must belong to the business. Every one of those is a `P0001` whose message names the thing
 * to fix, so `ownerErrorMessage` passes them through rather than flattening them.
 *
 * `p_booking` is nullable in the RPC — a payment can be recorded against the salon alone — but
 * nothing calls it that way in either client, so this signature requires a booking. Widen it
 * when there is a surface that needs it, not before.
 */
export async function recordPayment(
  supabase: SupabaseClient,
  {
    businessId,
    bookingId,
    amountNu,
    kind,
    method,
    note,
  }: {
    businessId: string;
    bookingId: string;
    /** Always **positive**; the sign is applied here from `kind`. */
    amountNu: number;
    kind: PaymentKind;
    method: PaymentMethod;
    note?: string | null;
  },
): Promise<Payment> {
  const { data, error } = await supabase.rpc("record_payment", {
    p_business: businessId,
    p_booking: bookingId,
    p_amount: kind === "refund" ? -Math.abs(amountNu) : Math.abs(amountNu),
    p_method: method,
    p_kind: kind,
    p_note: note?.trim() ? note.trim() : null,
  });
  if (error) throw error;
  return toPayment(oneRow(data, "record_payment"));
}

/* --------------------------------------------------------------------------
   Reference photos — the PRIVATE `booking-media` bucket.
   -------------------------------------------------------------------------- */

/**
 * Upload one reference photo and return its **object path**, not a URL.
 *
 * Storage RLS requires the first path segment to be the caller's own uid, and reads
 * go through short-lived signed URLs. These photos can identify a person, so the
 * bucket is never world-readable — handing a public URL around would defeat that.
 */
export async function uploadBookingPhoto(
  supabase: SupabaseClient,
  blob: Blob,
  contentType = "image/jpeg",
): Promise<string> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Sign-in required to attach a photo.");

  const objectPath = `${user.id}/${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage
    .from("booking-media")
    .upload(objectPath, blob, { contentType, upsert: true });
  if (error) throw error;
  return objectPath;
}

/** One-hour signed URLs for private booking-media paths. */
export async function signedBookingMediaUrls(
  supabase: SupabaseClient,
  paths: string[],
): Promise<string[]> {
  if (paths.length === 0) return [];
  const { data, error } = await supabase.storage
    .from("booking-media")
    .createSignedUrls(paths, 3600);
  if (error) throw error;
  return (data ?? [])
    .map((entry) => entry.signedUrl)
    .filter((url): url is string => Boolean(url));
}

/** Best-effort cleanup of photos uploaded for a booking that never happened. */
export async function deleteBookingPhotos(
  supabase: SupabaseClient,
  paths: string[],
): Promise<void> {
  if (paths.length === 0) return;
  try {
    await supabase.storage.from("booking-media").remove(paths);
  } catch {
    // Orphan cleanup. Never surfaced — the customer's booking already succeeded.
  }
}

/** Attach uploaded photo paths to a booking. Sort order is the pick order. */
export async function addBookingAttachments(
  supabase: SupabaseClient,
  bookingId: string,
  paths: string[],
): Promise<void> {
  if (paths.length === 0) return;
  const { error } = await supabase.from("booking_attachments").insert(
    paths.map((path, sort) => ({ booking_id: bookingId, url: path, sort })),
  );
  if (error) throw error;
}

/* --------------------------------------------------------------------------
   Hairstyles — the Pro-plan booking extra.
   -------------------------------------------------------------------------- */

/**
 * The style catalogue, optionally narrowed to a service's audience so a men's cut
 * doesn't offer updos. A null-gender style suits everyone and is always included —
 * the same "missing data is not an exclusion" rule as the service gender filter.
 */
export async function fetchHairstyles(
  supabase: SupabaseClient,
  gender?: string | null,
): Promise<Hairstyle[]> {
  let query = supabase.from("hairstyles").select("*").eq("is_active", true);
  if (gender) query = query.or(`gender.is.null,gender.eq.${gender}`);
  const { data } = await query.order("name", { ascending: true });
  return ((data ?? []) as Record<string, unknown>[]).map(toHairstyle);
}

/** Best-effort: the booking already exists and the style is a preference. */
export async function setBookingHairstyle(
  supabase: SupabaseClient,
  bookingId: string,
  hairstyleId: string | null,
): Promise<void> {
  const { error } = await supabase.rpc("set_booking_hairstyle", {
    p_booking: bookingId,
    p_hairstyle: hairstyleId,
  });
  if (error) throw error;
}

/* --------------------------------------------------------------------------
   Reviews.
   -------------------------------------------------------------------------- */

/** Bookings the caller has already reviewed, so the action can be hidden. */
export async function fetchMyReviewedBookingIds(
  supabase: SupabaseClient,
): Promise<Set<string>> {
  const { data } = await supabase.from("reviews").select("booking_id");
  return new Set(
    (data ?? [])
      .map((r) => r.booking_id as string | null)
      .filter((id): id is string => id != null),
  );
}

/**
 * Write a review and its photos in one call.
 *
 * `create_review_with_photos` is SECURITY **INVOKER**, which is deliberate: the
 * `reviews_insert` RLS policy stays the authority on who may review what, rather than
 * a definer function re-implementing it.
 */
export async function createReviewWithPhotos(
  supabase: SupabaseClient,
  {
    bookingId,
    businessId,
    staffMemberId,
    rating,
    body,
    photoUrls,
  }: {
    bookingId: string;
    businessId: string;
    staffMemberId?: string | null;
    rating: number;
    body?: string | null;
    photoUrls?: string[];
  },
): Promise<void> {
  const { error } = await supabase.rpc("create_review_with_photos", {
    p_booking: bookingId,
    p_business: businessId,
    p_staff: staffMemberId ?? null,
    p_rating: rating,
    p_body: body?.trim() ? body.trim() : null,
    p_photo_urls: photoUrls ?? [],
  });
  if (error) throw error;
}

/**
 * Upload a review photo to the **public** `media` bucket and return its URL.
 *
 * Different bucket from a booking's reference photos, and deliberately so: a review
 * photo is published beside the review for everyone to see, whereas a reference photo
 * is a private instruction to one stylist.
 *
 * **This used to pass `upsert: true`, which could not have worked.** Every upload to
 * `media` was failing for any non-service-role user, because `20260720000001` dropped
 * the bucket's SELECT policy and an upsert quietly needs it. Nothing caught it here
 * because there are **0 `review_photos` rows on live data**, so this path had never run;
 * found while building 2e's avatar upload, which had the same bug.
 * `20260804000003_media_own_object_select` in `../tho` fixes the root cause —
 * `uploadAvatar` in `./profile.ts` carries the full note.
 *
 * The timestamp is kept regardless: a unique path is its own cache key, so no `?v=` is
 * needed, and two photos on one review can never race for the same object.
 */
export async function uploadReviewPhoto(
  supabase: SupabaseClient,
  bookingId: string,
  index: number,
  blob: Blob,
  contentType = "image/jpeg",
): Promise<string> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Sign-in required to add a photo.");

  // Storage RLS requires the caller's uid as the first segment.
  const objectPath = `${user.id}/reviews/${bookingId}-${index}-${Date.now()}.jpg`;
  const { error } = await supabase.storage
    .from("media")
    .upload(objectPath, blob, { contentType });
  if (error) throw error;

  const {
    data: { publicUrl },
  } = supabase.storage.from("media").getPublicUrl(objectPath);
  return publicUrl;
}
