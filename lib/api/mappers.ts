import { planFromString } from "../entitlements";
import type {
  Business,
  BusinessPhoto,
  BusinessStatus,
  BusinessType,
  CatalogService,
  Category,
  Hairstyle,
  Offer,
  Product,
  ProductCategory,
  QueueJoinMode,
  Review,
  SalonAvailability,
  ServiceItem,
  StaffMember,
} from "../types/salon";
import type {
  Booking,
  BookingItem,
  BookingSource,
  BookingStatus,
  Payment,
  Slot,
  WorkingHour,
} from "../types/booking";
import { queueStatusFromWire, type QueueEntry } from "../types/queue";
import type { Conversation, Message } from "../types/chat";
import type { AppNotification } from "../types/notification";
import type {
  DashboardData,
  HeatCell,
  KpiSet,
  ServiceStat,
  StaffStat,
  TrendPoint,
} from "../types/analytics";
import type {
  ClientHistoryEntry,
  ClientSummary,
  LoyaltyBalance,
  LoyaltyEarnMode,
  LoyaltyProgram,
  LoyaltyRedemption,
  LoyaltyRedemptionStatus,
  LoyaltyReward,
  LoyaltyRewardType,
  LoyaltyTransaction,
  LoyaltyTransactionKind,
  Order,
  OrderItem,
  ProductReview,
  PayrollRow,
  PlanChangeRequest,
  TaxEstimate,
} from "../types/back-office";
import { orderStatusFromWire } from "../types/back-office";

/**
 * Row → model mappers, one per table, ported from the `fromMap` factories in
 * `tho/app/lib/data/models.dart`.
 *
 * This is the **only** boundary where snake_case and ISO strings exist. Above it
 * everything is camelCase with real `Date`s, so no component has to wonder which
 * it is holding.
 *
 * Defaults match the Dart originals exactly — several of them are load-bearing
 * (`queue_enabled` defaults *true*, `plan` fails closed to `basic`).
 */

type Row = Record<string, unknown>;

const str = (v: unknown): string | null =>
  typeof v === "string" && v.length > 0 ? v : null;
const numOrNull = (v: unknown): number | null =>
  v == null ? null : Number.isFinite(Number(v)) ? Number(v) : null;
const dateOrNull = (v: unknown): Date | null =>
  typeof v === "string" ? new Date(v) : null;
/**
 * A Postgres `text[]`, which PostgREST sends as a JSON array.
 *
 * Always an array, never null: every consumer of `tags` / `hair_types` / `concerns` wants
 * to map or check `.length`, and a nullable one would put the same `?? []` at each of them.
 * Non-strings are dropped rather than coerced — a stray number in a text column is bad data,
 * and `String(null)` rendering as "null" on a product page is the worse failure.
 */
const strArray = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.length > 0) : [];

export function toBusiness(m: Row): Business {
  return {
    id: m.id as string,
    name: m.name as string,
    description: str(m.description),
    addressText: str(m.address_text),
    // No `city`. The column exists, but on 8 of the 13 live salons it contradicts
    // the salon's own `address_text` — "Norzin Lam, Thimphu" filed under Paro,
    // "Zhung Lam, Phuentsholing" under Paro. `addressText` is the field the owner
    // actually maintains and the only one worth showing.
    phone: str(m.phone),
    coverUrl: str(m.cover_url),
    timezone: (str(m.timezone) ?? "Asia/Thimphu") as string,
    cancellationWindowHours: numOrNull(m.cancellation_window_hours) ?? 12,
    isActive: (m.is_active as boolean | null) ?? true,
    lat: numOrNull(m.lat),
    lng: numOrNull(m.lng),
    // Merged in a second pass by `withRating`; absent on the raw row.
    avgRating: numOrNull(m.avg_rating),
    reviewCount: numOrNull(m.review_count) ?? 0,
    plan: planFromString(str(m.plan)),
    businessType: ((str(m.business_type) ?? "salon") as BusinessType),
    serviceRadiusKm: numOrNull(m.service_radius_km),
    whatsappPhone: str(m.whatsapp_phone),
    // Defaults true — an owner opts *out* of the queue, not in.
    queueEnabled: (m.queue_enabled as boolean | null) ?? true,
    queueJoinMode: ((str(m.queue_join_mode) ?? "anywhere") as QueueJoinMode),
    /*
      `delivery_enabled` defaults **false** rather than true: a projection that does not name the
      column must not make a salon look as though it delivers, because the checkout would then
      offer a fulfilment `place_order` refuses. The fee and the threshold are read the same way
      they are used — a missing fee is no fee, a missing threshold is no free delivery.
    */
    deliveryEnabled: m.delivery_enabled === true,
    deliveryFeeNu: numOrNull(m.delivery_fee_nu) ?? 0,
    freeDeliveryOverNu: numOrNull(m.free_delivery_over_nu),
    reminderChannel: str(m.reminder_channel) ?? "push",
    // The owner console's settings form is the only reader of these three, added in 3b so a
    // field can show what is stored rather than an empty box over a real value. `null` is a
    // meaningful goal — the dashboard gauge reads it as "no target".
    monthlyRevenueGoal: numOrNull(m.monthly_revenue_goal),
    rebookingEnabled: (m.rebooking_enabled as boolean | null) ?? false,
    rebookingDays: numOrNull(m.rebooking_days) ?? 30,
    /*
      **Defaults to `approved`, and that is deliberate rather than optimistic.**

      Most rows reach this mapper through a customer read whose RLS has already filtered to
      approved salons, and `BUSINESS_PUBLIC_SELECT` does not ask for the column — so a
      missing value means "this projection has no opinion", not "unreviewed". Failing closed
      to `pending` here would put an "Under review" badge on every salon on Discover.

      An owner's own read is `select("*")` as `authenticated`, which holds all 39 columns, so
      the real value always arrives on the one surface that acts on it.
    */
    status: (str(m.status) ?? "approved") as BusinessStatus,
    rejectionReason: str(m.rejection_reason),
  };
}

/**
 * Attach an aggregate rating.
 *
 * Separate from `toBusiness` and taking `avg` as an explicit nullable, because
 * an unrated salon must *clear* the field rather than keep a stale value — the
 * Dart original has the same carve-out for exactly this reason.
 *
 * **The spread is what keeps this honest as `Business` grows.** Upstream wrote its
 * equivalent as a 27-field hand-written constructor and it silently dropped every field it
 * did not name — `status` would have been the fourth to go that way, on the discovery screen,
 * which merges ratings in a second pass over the same rows. Do not expand this into a
 * field-by-field copy.
 */
export function withRating(
  b: Business,
  avg: number | null,
  count: number,
): Business {
  return { ...b, avgRating: avg, reviewCount: count };
}

export function toCategory(m: Row): Category {
  return {
    id: m.id as string,
    name: m.name as string,
    slug: m.slug as string,
    icon: str(m.icon),
  };
}

export function toServiceItem(m: Row): ServiceItem {
  return {
    id: m.id as string,
    name: m.name as string,
    description: str(m.description),
    durationMinutes: numOrNull(m.duration_minutes) ?? 30,
    price: numOrNull(m.price) ?? 0,
    isActive: (m.is_active as boolean | null) ?? true,
    imageUrl: str(m.image_url),
    gender: str(m.gender),
    catalogId: str(m.catalog_id),
    category: str(m.category),
    categorySort: numOrNull(m.category_sort),
  };
}

export function toStaffMember(m: Row): StaffMember {
  return {
    id: m.id as string,
    displayName: m.display_name as string,
    role: (str(m.role) ?? "barber") as string,
    isActive: (m.is_active as boolean | null) ?? true,
    profileId: str(m.profile_id),
    photoUrl: str(m.photo_url),
    businessId: str(m.business_id),
    // Both NOT NULL DEFAULT 0 in the table, so the fallback only covers a select that
    // named neither column, and 0 is the honest answer on a page with no business showing
    // pay. That is now the **default**: `anon` holds no SELECT privilege on either column,
    // so every public projection omits them (`STAFF_PUBLIC_SELECT` in `./salon.ts`).
    //
    // This comment used to claim `fetchStaffById` already had "a narrow public projection".
    // It did not — it was `select("*")`, which is why `/stylist/[id]` 42501'd for anyone not
    // signed in. The intent was recorded here and never implemented there.
    //
    // **The fallback is therefore a hazard as well as a convenience.** An owner surface that
    // reads pay must ask for it (`fetchStaff(..., { withPay: true })`); forget, and this
    // line quietly turns a real salary into 0 that a form will write back.
    commissionPct: numOrNull(m.commission_pct) ?? 0,
    baseSalaryNu: numOrNull(m.base_salary_nu) ?? 0,
  };
}

export function toCatalogService(m: Row): CatalogService {
  return {
    id: m.id as string,
    slug: m.slug as string,
    name: m.name as string,
    gender: m.gender as string,
    category: m.category as string,
    defaultImageUrl: str(m.default_image_url),
    defaultDurationMinutes: numOrNull(m.default_duration_minutes) ?? 30,
    defaultPrice: numOrNull(m.default_price) ?? 0,
  };
}

export function toWorkingHour(m: Row): WorkingHour {
  return {
    id: m.id as string,
    dayOfWeek: Number(m.day_of_week),
    startTime: m.start_time as string,
    endTime: m.end_time as string,
  };
}

/** `business_hours` uses open_time/close_time; staff hours use start/end. */
export function toBusinessHour(m: Row): WorkingHour {
  return {
    id: m.id as string,
    dayOfWeek: Number(m.day_of_week),
    startTime: m.open_time as string,
    endTime: m.close_time as string,
  };
}

export function toReview(m: Row): Review {
  const raw = Array.isArray(m.review_photos) ? (m.review_photos as Row[]) : [];
  return {
    id: m.id as string,
    rating: Number(m.rating),
    body: str(m.body),
    createdAt: new Date(m.created_at as string),
    // Sorted here rather than trusting the join: PostgREST makes no ordering
    // promise on an embedded resource, and the first photo the customer picked
    // should lead the strip.
    //
    // `id` is whatever the select asked for — null when it asked for none, which
    // is what makes the report control fall back to the review. See `ReviewPhoto`.
    photos: raw
      .slice()
      .sort((a, b) => (numOrNull(a.sort) ?? 0) - (numOrNull(b.sort) ?? 0))
      .filter((p) => typeof p.url === "string" && (p.url as string).length > 0)
      .map((p) => ({ id: str(p.id), url: p.url as string })),
  };
}

export function toOffer(m: Row): Offer {
  const biz = (m.businesses ?? null) as Row | null;
  return {
    id: m.id as string,
    businessId: m.business_id as string,
    title: m.title as string,
    description: str(m.description),
    discountPct: numOrNull(m.discount_pct),
    startsOn: dateOrNull(m.starts_on),
    endsOn: dateOrNull(m.ends_on),
    isActive: (m.is_active as boolean | null) ?? true,
    businessName: biz ? str(biz.name) : null,
    businessCoverUrl: biz ? str(biz.cover_url) : null,
  };
}

/**
 * One product row, from **either** shape.
 *
 * `product_cards` is the read every customer surface now uses: it carries the salon name,
 * the brand and category names, the computed `discount_pct` and the rating aggregates as
 * flat columns. The bare `products` table is still read by the owner's catalogue manager,
 * where a join to a public view would be the wrong grant and the aggregates mean nothing.
 *
 * So the salon name is taken from **either** the view's `business_name` column or the
 * table read's `businesses(name)` embed. Reading only one of the two is what would make a
 * card silently lose its attribution the next time a call site moved between them.
 */
export function toProduct(m: Row): Product {
  const biz = (m.businesses ?? null) as Row | null;
  return {
    id: m.id as string,
    businessId: m.business_id as string,
    name: m.name as string,
    priceNu: numOrNull(m.price_nu) ?? 0,
    description: str(m.description),
    photoUrl: str(m.photo_url),
    inStock: (m.in_stock as boolean | null) ?? true,
    isArchived: (m.is_archived as boolean | null) ?? false,
    sortOrder: numOrNull(m.sort_order) ?? 0,
    businessName: str(m.business_name) ?? (biz ? str(biz.name) : null),

    brandId: str(m.brand_id),
    brandName: str(m.brand_name),
    categoryId: str(m.category_id),
    categoryName: str(m.category_name),
    tags: strArray(m.tags),
    hairTypes: strArray(m.hair_types),
    concerns: strArray(m.concerns),
    volume: str(m.volume),
    ingredients: str(m.ingredients),
    howToUse: str(m.how_to_use),
    compareAtNu: numOrNull(m.compare_at_nu),

    discountPct: numOrNull(m.discount_pct),
    // `rating_avg` arrives as a numeric, which PostgREST sends as a string.
    ratingAvg: numOrNull(m.rating_avg),
    ratingCount: numOrNull(m.rating_count) ?? 0,
    trendingViews: numOrNull(m.trending_views) ?? 0,
    createdAt: dateOrNull(m.created_at),
  };
}

export function toProductCategory(m: Row): ProductCategory {
  return {
    id: m.id as string,
    name: m.name as string,
    slug: m.slug as string,
    icon: str(m.icon),
    sort: numOrNull(m.sort) ?? 0,
  };
}

export function toBusinessPhoto(m: Row): BusinessPhoto {
  return { id: m.id as string, url: m.url as string };
}

/**
 * A booking with its embeds, ported from `Booking.fromMap`.
 *
 * `businesses` / `staff_members` / `customer` arrive as embedded objects, and
 * `booking_items` / `booking_attachments` as arrays. Every one is optional: the same
 * mapper serves a bare `create_booking` return (no embeds at all) and the fully
 * joined list read.
 */
export function toBooking(m: Row): Booking {
  const biz = (m.businesses ?? null) as Row | null;
  const staff = (m.staff_members ?? null) as Row | null;
  const customer = (m.customer ?? null) as Row | null;
  const rawItems = Array.isArray(m.booking_items) ? (m.booking_items as Row[]) : [];
  const rawAttachments = Array.isArray(m.booking_attachments)
    ? (m.booking_attachments as Row[])
    : [];

  return {
    id: m.id as string,
    status: (m.status as BookingStatus) ?? "pending",
    source: (str(m.source) ?? "app") as BookingSource,
    startTs: new Date(m.start_ts as string),
    endTs: new Date(m.end_ts as string),
    totalPrice: numOrNull(m.total_price) ?? 0,
    businessId: str(m.business_id) ?? undefined,
    staffMemberId: str(m.staff_member_id),
    businessName: biz ? str(biz.name) : null,
    businessAddress: biz ? str(biz.address_text) : null,
    businessCoverUrl: biz ? str(biz.cover_url) : null,
    staffName: staff ? str(staff.display_name) : null,
    customerProfileId: str(m.customer_profile_id),
    // The profile's own name wins over the walk-in snapshot, as the Dart does.
    customerName: (customer ? str(customer.full_name) : null) ?? str(m.customer_name),
    customerPhone: (customer ? str(customer.phone) : null) ?? str(m.customer_phone),
    customerAvatarUrl: customer ? str(customer.avatar_url) : null,
    customerNote: str(m.customer_note),
    items: rawItems.map(toBookingItem),
    // `url` is the column name, but the value is an object *path* in the private
    // bucket. The field is named for what it holds, not for where it is stored.
    attachmentPaths: rawAttachments
      .map((a) => str(a.url))
      .filter((p): p is string => p != null),
    // `BOOKING_SELECT` is `*`, so the column already arrives on every booking read —
    // the customer's list, one booking, and the owner's day. Defaulted rather than left
    // undefined, because the toggle's checked state is `!remindersMuted` and a missing
    // value must read as "reminders on", which is the column's own default.
    remindersMuted: (m.reminders_muted as boolean | null) ?? false,
    businessPlan: biz ? str(biz.plan) : null,
  };
}

export function toBookingItem(m: Row): BookingItem {
  return {
    id: (str(m.id) ?? `${m.service_id}-${m.service_name}`) as string,
    serviceId: str(m.service_id),
    name: (str(m.service_name) ?? "Service") as string,
    price: numOrNull(m.price) ?? 0,
    durationMinutes: numOrNull(m.duration_minutes) ?? 0,
  };
}

export function toSlot(m: Row): Slot {
  return {
    start: new Date(m.slot_start as string),
    end: new Date(m.slot_end as string),
  };
}

export function toPayment(m: Row): Payment {
  return {
    id: m.id as string,
    amountNu: numOrNull(m.amount_nu) ?? 0,
    // Both columns are `not null` with a CHECK, so the fallbacks only cover a projection that
    // named neither. `'full'` rather than the old `'payment'`, which is not one of the four
    // values `payments_kind_check` allows — see `PaymentKind`. The cast is the honest shape of
    // reading an enum out of a text column: the constraint is the guarantee, not this line.
    kind: (str(m.kind) ?? "full") as Payment["kind"],
    method: (str(m.method) ?? "cash") as Payment["method"],
    createdAt: new Date(m.created_at as string),
  };
}

/**
 * A queue entry, ported from `QueueEntry.fromMap`.
 *
 * **Three read paths, three different row shapes**, and the differences are
 * load-bearing rather than cosmetic:
 *
 * 1. The `queue_active_line` RPC returns a flat, deliberately PII-free row —
 *    `service_minutes` and `serving_remaining_min` as plain columns, no
 *    `businesses` embed, and **no `business_id` at all**, because the caller named
 *    the shop in `p_business`. Hence `fallbackBusinessId`: without it every row
 *    from the one read the live view actually polls fails to map, and a 200
 *    response surfaces to the customer as "check your connection".
 * 2. A direct `queue_entries` read embeds `services(duration_minutes)` and
 *    `businesses(name)`.
 * 3. `join_queue` / `check_in_booking` return the bare row with no embeds.
 *
 * The embed wins over the flat column when both are present, and `serviceMinutes`
 * defaults to 20 — the same default `queue_active_line` coalesces to server-side,
 * so a service-less walk-in is costed identically on both sides.
 */
/**
 * Seconds left on a stepped-out hold, from **either shape a row arrives in**.
 *
 * `deferred_secs_left` is the server's own countdown and is the 8th column
 * `queue_active_line` gained in `20260902000005`. It wins whenever present, because that is
 * the path whose ordering a customer's device must not be able to influence. The owner
 * board reads `queue_entries` directly, so there it is derived from the raw
 * `deferred_until` timestamp.
 *
 * **A hold already in the past is not a hold**: both shapes floor at 0, which is exactly
 * what `isDeferred` tests, so a lapsed hold sorts by `joined_at` again with no sweeper and
 * nothing to reap it.
 */
function deferredSecondsFrom(m: Row): number {
  const flat = numOrNull(m.deferred_secs_left);
  if (flat != null) return Math.max(0, Math.trunc(flat));
  const until = dateOrNull(m.deferred_until);
  if (until == null) return 0;
  return Math.max(0, Math.floor((until.getTime() - Date.now()) / 1000));
}

/** `bumped_at` (owner read) or `bumped_secs_ago` (`queue_active_line`); null when never bumped. */
function bumpedAtFrom(m: Row): Date | null {
  const at = dateOrNull(m.bumped_at);
  if (at) return at;
  const ago = numOrNull(m.bumped_secs_ago);
  return ago == null ? null : new Date(Date.now() - ago * 1000);
}

export function toQueueEntry(m: Row, fallbackBusinessId?: string): QueueEntry {
  const service = (m.services ?? null) as Row | null;
  const biz = (m.businesses ?? null) as Row | null;
  const embedded = service ? numOrNull(service.duration_minutes) : null;

  // The customer's profile, present only on the owner board's read — the customer's own
  // `queue_active_line` projection is deliberately PII-free, so these stay null there.
  // PostgREST returns an embed as an object or, on some shapes, a one-element array.
  const profileEmbed = m["profiles"];
  const profile = (Array.isArray(profileEmbed) ? profileEmbed[0] : profileEmbed) as
    | Row
    | null
    | undefined;

  return {
    id: m.id as string,
    businessId: str(m.business_id) ?? fallbackBusinessId ?? "",
    staffMemberId: str(m.staff_member_id),
    serviceId: str(m.service_id),
    customerProfileId: str(m.customer_profile_id),
    bookingId: str(m.booking_id),
    // The linked profile's name first, then the one typed at the counter.
    //
    // `queue_entries.customer_name` is populated **only** for a walk-in a staff member
    // added by hand, so reading it alone labels every customer who joined the line
    // themselves as "Walk-in" — which is exactly what the Flutter board does, avatar and
    // phone showing beside the wrong name. Null on the customer's own PII-free RPC path,
    // where no name is wanted anyway.
    customerName: (profile ? str(profile.full_name) : null) ?? str(m.customer_name),
    status: queueStatusFromWire(str(m.status)),
    priorityAt: dateOrNull(m.priority_at),
    joinedAt: new Date(m.joined_at as string),
    serviceMinutes: embedded ?? numOrNull(m.service_minutes) ?? 20,
    servingRemainingMinutes: numOrNull(m.serving_remaining_min) ?? 0,
    deferredSecondsLeft: deferredSecondsFrom(m),
    bumpedAt: bumpedAtFrom(m),
    businessName: biz ? str(biz.name) : null,
    customerPhone: profile ? str(profile.phone) : null,
    customerAvatarUrl: profile ? str(profile.avatar_url) : null,
  };
}

/**
 * One row of `salons_available_today`.
 *
 * `queue_line` is a **jsonb array**, not a PostgREST embed, so it arrives already parsed
 * and each element is mapped by the same `toQueueEntry` the customer's live view uses. The
 * projection is `queue_active_line`'s exactly — PII-free and **without `business_id`** —
 * which is what the fallback argument on that mapper exists for. Without it every entry
 * would map with an empty `businessId` and the ETA would still be right, but any future
 * reader grouping by salon would silently get one bucket.
 *
 * A malformed or absent array yields an empty line rather than throwing: one salon's line
 * failing to parse must not blank the whole row for every other salon.
 */
export function toSalonAvailability(m: Row): SalonAvailability {
  const businessId = str(m.business_id) ?? "";
  const line = Array.isArray(m.queue_line) ? m.queue_line : [];
  return {
    businessId,
    nextSlot: dateOrNull(m.next_slot),
    openCount: numOrNull(m.open_count) ?? 0,
    queueLine: line
      .filter((e): e is Row => e != null && typeof e === "object")
      .map((e) => toQueueEntry(e, businessId)),
    barberCount: numOrNull(m.barber_count) ?? 0,
  };
}

/**
 * A notification row.
 *
 * `payload` is the event's own data, not a rendered message — `notificationText` in
 * `lib/notification-copy.ts` composes the words from it. Deliberately **not** normalised
 * or narrowed here: a new event type must be able to arrive with new fields and reach the
 * copy module intact rather than being flattened at this boundary.
 */
export function toNotification(m: Row): AppNotification {
  const payload = m.payload;
  return {
    id: m.id as string,
    eventType: str(m.event_type) ?? "notification",
    payload:
      payload != null && typeof payload === "object" && !Array.isArray(payload)
        ? (payload as Record<string, unknown>)
        : {},
    // The server's own copy, since `20260807000020`/`…21`. `notificationText` prefers these
    // over the local composer — see the fields' note.
    title: str(m.title),
    body: str(m.body),
    createdAt: new Date(m.created_at as string),
    readAt: dateOrNull(m.read_at),
    bookingId: str(m.booking_id),
    orderId: str(m.order_id),
  };
}

export function toConversation(m: Row): Conversation {
  const biz = (m.businesses ?? null) as Row | null;
  return {
    id: m.id as string,
    businessId: m.business_id as string,
    customerProfileId: m.customer_profile_id as string,
    customerName: str(m.customer_name),
    businessName: biz ? str(biz.name) : null,
    businessCoverUrl: biz ? str(biz.cover_url) : null,
    businessOwnerId: biz ? str(biz.owner_id) : null,
    lastMessage: str(m.last_message),
    lastMessageAt: dateOrNull(m.last_message_at),
    customerLastReadAt: dateOrNull(m.customer_last_read_at),
    businessLastReadAt: dateOrNull(m.business_last_read_at),
  };
}

export function toMessage(m: Row): Message {
  return {
    id: m.id as string,
    senderProfileId: m.sender_profile_id as string,
    body: (str(m.body) ?? "") as string,
    createdAt: new Date(m.created_at as string),
  };
}

export function toHairstyle(m: Row): Hairstyle {
  return {
    id: m.id as string,
    name: m.name as string,
    imageUrl: str(m.image_url),
    gender: str(m.gender),
  };
}

// ============================================================ 3c — analytics ===
//
// The dashboard arrives as one jsonb blob rather than a row set, so these read nested
// objects instead of columns. Every numeric goes through `num`: jsonb makes no distinction
// between `0` and `0.0`, and a `numeric(12,2)` sum comes back as a *string* once it passes
// what a JSON number can hold exactly — which is why the Dart reads all of them `as num`
// and why `numOrNull` is not enough on its own here (an absent key must be 0, not null).

const num = (v: unknown): number => (Number.isFinite(Number(v)) ? Number(v) : 0);

export function toKpiSet(m: Row): KpiSet {
  return {
    revenue: num(m.revenue),
    revenuePrev: num(m.revenue_prev),
    bookings: num(m.bookings),
    bookingsPrev: num(m.bookings_prev),
    avgTicket: num(m.avg_ticket),
    avgTicketPrev: num(m.avg_ticket_prev),
    utilization: num(m.utilization),
    utilizationPrev: num(m.utilization_prev),
  };
}

export function toTrendPoint(m: Row): TrendPoint {
  return {
    bucketStart: new Date(m.bucket_start as string),
    revenue: num(m.revenue),
    bookings: num(m.bookings),
    appRevenue: num(m.app_revenue),
    walkInRevenue: num(m.walk_in_revenue),
  };
}

export function toStaffStat(m: Row): StaffStat {
  return {
    staffId: m.staff_id as string,
    name: m.name as string,
    revenue: num(m.revenue),
    bookings: num(m.bookings),
    pct: num(m.pct),
    avgRating: numOrNull(m.avg_rating),
  };
}

export function toServiceStat(m: Row): ServiceStat {
  return {
    serviceId: m.service_id as string,
    name: m.name as string,
    revenue: num(m.revenue),
    bookings: num(m.bookings),
    pct: num(m.pct),
  };
}

/** The RPC names the count `bookings`; the grid has no other number, so it is `count`. */
export function toHeatCell(m: Row): HeatCell {
  return { dow: num(m.dow), hour: num(m.hour), count: num(m.bookings) };
}

/**
 * The whole `analytics_dashboard` payload.
 *
 * Every list defaults to empty when its key is absent or null, so a salon in its first week
 * renders the low-data empty states instead of throwing — the same defensiveness
 * `DashboardData.fromMap` has, and the reason a brand-new salon's Insights tab is blank
 * rather than broken.
 */
export function toDashboardData(m: Row): DashboardData {
  const list = (v: unknown): Row[] => (Array.isArray(v) ? (v as Row[]) : []);
  const obj = (v: unknown): Row => (v && typeof v === "object" ? (v as Row) : {});
  const goal = obj(m.goal);
  return {
    kpis: toKpiSet(obj(m.kpis)),
    revenue: list(m.revenue_series).map(toTrendPoint),
    retention: {
      newCustomers: num(obj(m.retention).new_customers),
      returningCustomers: num(obj(m.retention).returning_customers),
    },
    topStaff: list(m.top_staff).map(toStaffStat),
    topServices: list(m.top_services).map(toServiceStat),
    ops: {
      completed: num(obj(m.ops).completed),
      noShow: num(obj(m.ops).no_show),
      cancelled: num(obj(m.ops).cancelled),
    },
    // `monthly_goal` stays null rather than becoming 0: a goal of nothing and no goal at all
    // are the same state (the settings form stores 0 as null), and the gauge reads "—" for it.
    goal: {
      monthlyGoal: numOrNull(goal.monthly_goal),
      monthToDateRevenue: num(goal.month_to_date_revenue),
    },
  };
}

// ========================================================== 3c — back office ===

export function toClientSummary(m: Row): ClientSummary {
  const profileId = str(m.customer_profile_id);
  const displayName = (str(m.display_name) ?? "Guest") as string;
  const phone = str(m.phone);
  return {
    customerProfileId: profileId,
    displayName,
    phone,
    visits: num(m.visits),
    totalSpend: num(m.total_spend),
    lastVisit: dateOrNull(m.last_visit),
    nextUpcoming: dateOrNull(m.next_upcoming),
    hasNote: (m.has_note as boolean | null) ?? false,
    // The RPC groups by `coalesce(customer_profile_id::text, 'walkin:'||name||':'||phone)`
    // but only returns the id, so the walk-in half is rebuilt here. Two different walk-ins
    // with the same name and no phone collapse into one row server-side, so this key is as
    // unique as the row it labels — no more, and that is the RPC's decision, not ours.
    groupKey: profileId ?? `walkin:${displayName}:${phone ?? ""}`,
  };
}

export function toClientHistoryEntry(m: Row): ClientHistoryEntry {
  return {
    bookingId: m.booking_id as string,
    startTs: new Date(m.start_ts as string),
    status: (str(m.status) ?? "") as string,
    totalPrice: num(m.total_price),
    services: str(m.services),
  };
}

export function toProductReview(m: Row): ProductReview {
  return {
    id: m.id as string,
    productId: m.product_id as string,
    orderId: m.order_id as string,
    rating: num(m.rating),
    body: str(m.body),
    createdAt: new Date(m.created_at as string),
  };
}

export function toOrderItem(m: Row): OrderItem {
  return {
    id: m.id as string,
    productId: str(m.product_id),
    nameSnapshot: m.name_snapshot as string,
    priceNuSnapshot: num(m.price_nu_snapshot),
    qty: num(m.qty),
    lineTotalNu: num(m.line_total_nu),
  };
}

/**
 * An order and its line items.
 *
 * Items are sorted by name here for the same reason `toReview` sorts photos: PostgREST makes
 * no ordering promise about an embedded resource, and a receipt whose lines reshuffle
 * between two loads of the same page looks like a different order.
 */
export function toOrder(m: Row): Order {
  const biz = (m.businesses ?? null) as Row | null;
  const items = (Array.isArray(m.order_items) ? (m.order_items as Row[]) : []).map(toOrderItem);
  items.sort((a, b) => a.nameSnapshot.localeCompare(b.nameSnapshot));
  return {
    id: m.id as string,
    businessId: m.business_id as string,
    customerProfileId: m.customer_profile_id as string,
    /*
      **Narrowed, not cast.** `str(m.status) as OrderStatus` is what let the enum and the union
      go four days out of step in silence: a value the union does not model became an
      `OrderStatus` every consumer then trusted, and `ORDER_STATUS_LABEL` handed back
      `undefined`. `orderStatusFromWire` is the same boundary check `queueStatusFromWire` is,
      and the rule is the one the delivery statuses cost: normalise at the edge, so nothing
      inside has to wonder whether the union is honest.
    */
    status: orderStatusFromWire(str(m.status)),
    totalNu: num(m.total_nu),
    /*
      The checkout columns (`20260814000003`). **`num`, not `numOrNull`**: the migration adds all
      three as `not null default 0` and backfills `subtotal_nu` from `total_nu`, so a pre-checkout
      row is a complete row rather than an unknown one. Do not reintroduce the nullable form — see
      `Order`.

      `fulfilment` is normalised for the same reason `status` is. The column is `not null` with a
      CHECK admitting exactly two values, so the only null that can reach this line comes from a
      projection that does not select it, and `set_order_status`'s own `coalesce(…, 'pickup')` is
      the default to mirror.
    */
    subtotalNu: num(m.subtotal_nu),
    discountNu: num(m.discount_nu),
    deliveryFeeNu: num(m.delivery_fee_nu),
    fulfilment: str(m.fulfilment) === "delivery" ? "delivery" : "pickup",
    deliveryAddress: str(m.delivery_address),
    deliveryPhone: str(m.delivery_phone),
    deliveryNote: str(m.delivery_note),
    note: str(m.note),
    declineReason: str(m.decline_reason),
    placedAt: new Date(m.placed_at as string),
    updatedAt: new Date((str(m.updated_at) ?? m.placed_at) as string),
    businessName: biz ? str(biz.name) : null,
    items,
  };
}

export function toLoyaltyProgram(m: Row): LoyaltyProgram {
  return {
    businessId: m.business_id as string,
    // Defaults match the column defaults, which matter because a salon with no row at all is
    // rendered from these: `is_active` false (a program is opt-in), 10 points, Nu 10.
    isActive: (m.is_active as boolean | null) ?? false,
    earnMode: (str(m.earn_mode) ?? "per_visit") as LoyaltyEarnMode,
    pointsPerVisit: num(m.points_per_visit ?? 10),
    nuPerPoint: num(m.nu_per_point ?? 10),
  };
}

export function toLoyaltyReward(m: Row): LoyaltyReward {
  return {
    id: m.id as string,
    businessId: m.business_id as string,
    name: m.name as string,
    description: str(m.description),
    rewardType: (str(m.reward_type) ?? "percent_discount") as LoyaltyRewardType,
    percentOff: numOrNull(m.percent_off),
    amountNu: numOrNull(m.amount_nu),
    serviceRef: str(m.service_ref),
    productRef: str(m.product_ref),
    pointCost: num(m.point_cost),
    isActive: (m.is_active as boolean | null) ?? true,
    isArchived: (m.is_archived as boolean | null) ?? false,
    sortOrder: num(m.sort_order),
  };
}

export function toLoyaltyBalance(m: Row): LoyaltyBalance {
  return { balance: num(m.balance), held: num(m.held), available: num(m.available) };
}

/**
 * One row of the append-only points ledger.
 *
 * `points` is left **signed as stored** — negating a redeem here would make the balance the sum
 * of absolute values, and the ledger's own contract is that the balance is `sum(points)`.
 */
export function toLoyaltyTransaction(m: Row): LoyaltyTransaction {
  return {
    id: m.id as string,
    businessId: m.business_id as string,
    kind: (str(m.kind) ?? "earn") as LoyaltyTransactionKind,
    points: num(m.points),
    bookingId: str(m.booking_id),
    redemptionId: str(m.redemption_id),
    orderId: str(m.order_id),
    reason: str(m.reason),
    createdAt: new Date(m.created_at as string),
  };
}

export function toLoyaltyRedemption(m: Row): LoyaltyRedemption {
  return {
    id: m.id as string,
    businessId: m.business_id as string,
    customerProfileId: m.customer_profile_id as string,
    rewardId: str(m.reward_id),
    nameSnapshot: m.name_snapshot as string,
    typeSnapshot: (str(m.type_snapshot) ?? "percent_discount") as LoyaltyRewardType,
    valueSnapshot:
      typeof m.value_snapshot === "object" && m.value_snapshot !== null
        ? (m.value_snapshot as Record<string, unknown>)
        : null,
    pointCost: num(m.point_cost),
    code: m.code as string,
    status: (str(m.status) ?? "pending") as LoyaltyRedemptionStatus,
    requestedAt: new Date(m.requested_at as string),
  };
}

export function toPayrollRow(m: Row): PayrollRow {
  return {
    staffMemberId: m.staff_member_id as string,
    displayName: m.display_name as string,
    completedBookings: num(m.completed_bookings),
    serviceRevenue: num(m.service_revenue),
    commissionPct: num(m.commission_pct),
    commission: num(m.commission),
    baseSalaryNu: num(m.base_salary_nu),
    totalPay: num(m.total_pay),
  };
}

export function toTaxEstimate(m: Row): TaxEstimate {
  return {
    turnover: num(m.turnover),
    assessable: num(m.assessable),
    incomeTax: num(m.income_tax),
    effectiveRate: num(m.effective_rate),
    gstRequired: (m.gst_required as boolean | null) ?? false,
    gstEstimate: num(m.gst_estimate),
    filingDeadline: new Date(m.filing_deadline as string),
  };
}

export function toPlanChangeRequest(m: Row): PlanChangeRequest {
  return {
    id: m.id as string,
    businessId: m.business_id as string,
    requestedBy: m.requested_by as string,
    requestedPlan: m.requested_plan as "growth" | "pro",
    note: str(m.note),
    status: (str(m.status) ?? "pending") as PlanChangeRequest["status"],
    createdAt: new Date(m.created_at as string),
  };
}
