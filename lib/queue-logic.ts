import {
  isActiveQueueStatus,
  isDeferred,
  type QueueEntry,
  type QueueLockState,
  type QueueBlock,
  type QueueProjection,
  type QueueShopSummary,
  type QueueStatus,
  type QueueWalkSlot,
} from "./types/queue";
import { queueIsQrOnly, runsQueue, type Business } from "./types/salon";

/**
 * The walk-in line's arithmetic — a port of
 * `tho/app/lib/data/models.dart:1096-1322`, with its tests ported from
 * `tho/app/test/queue_logic_test.dart` case for case.
 *
 * **Keep the two suites in step.** These numbers are a promise made twice: the
 * join form projects a position and a wait *before* joining, and the live view
 * recomputes them a moment later. Both call the same functions here precisely so
 * one cannot contradict the other — a separately-derived preview is how a customer
 * gets told "#4 · ~45 min" and then shown "#6 · ~70 min".
 *
 * Everything is pure. The server owns the ordering; this only has to agree with it.
 */

/** Entries a specific barber will work through: theirs, plus the "Anyone" pool. */
export function orderedFor(staffId: string | null, all: QueueEntry[]): QueueEntry[] {
  return all
    .filter(
      (e) =>
        e.status === "waiting" && (e.staffMemberId === staffId || e.staffMemberId == null),
    )
    .sort(byPriorityThenFifo);
}

/**
 * Every waiting entry in the shop, in one order.
 *
 * Backs the "Anyone" case, where the customer is taken by whichever barber frees
 * first — so every waiting head counts, not just the unassigned pool.
 */
export function orderedShopWide(all: QueueEntry[]): QueueEntry[] {
  return all.filter((e) => e.status === "waiting").sort(byPriorityThenFifo);
}

/**
 * The server's ordering, mirrored term for term: `order by (deferred_until is not null and
 * deferred_until > now()), (priority_at is null), priority_at nulls last, joined_at` in
 * `private.queue_front`.
 *
 * Shared by both orderings above so a single barber's line and the shop-wide line can never
 * sort differently.
 *
 * **The hold leads, and it is the only term that can move somebody backwards.** Someone who
 * stepped out sorts behind everyone present while their hold runs, but keeps their row,
 * their `joinedAt` and their `priorityAt` — so when it lapses they drop straight back into
 * the place those two give them, still ahead of anyone who joined while they were away.
 * That is what shops actually do for someone who stepped out, and it is why the hold is a
 * sort term rather than a status: nothing has to reap it, and no state has to be unwound.
 *
 * Verified against the live database on synthetic rows before this shipped: an active hold
 * sorts last however early it joined, a **lapsed** hold returns to its natural FIFO place
 * ahead of later joiners, and priority still beats presence order.
 */
function byPriorityThenFifo(a: QueueEntry, b: QueueEntry): number {
  const aHeld = isDeferred(a);
  const bHeld = isDeferred(b);
  if (aHeld !== bHeld) return aHeld ? 1 : -1;
  const aPriority = a.priorityAt != null;
  const bPriority = b.priorityAt != null;
  if (aPriority !== bPriority) return aPriority ? -1 : 1;
  if (aPriority && bPriority) {
    const byPriority = a.priorityAt!.getTime() - b.priorityAt!.getTime();
    if (byPriority !== 0) return byPriority;
  }
  return a.joinedAt.getTime() - b.joinedAt.getTime();
}

/**
 * 1-based place in line.
 *
 * **Which line depends on the choice.** A specific barber counts that barber's
 * own-or-Anyone queue; **no preference counts the whole shop**. Before that
 * distinction existed the form could read "1 waiting · ~22 min" directly above
 * "You'd be #1 · ~22 min" while someone was plainly ahead — the badge was already
 * shop-wide and the position was not.
 */
export function positionOf(entry: QueueEntry, all: QueueEntry[]): number {
  const line =
    entry.staffMemberId != null ? orderedFor(entry.staffMemberId, all) : orderedShopWide(all);
  return line.findIndex((x) => x.id === entry.id) + 1;
}

/**
 * Minutes still owed on whatever is in the chair in `staffId`'s line.
 *
 * `orderedFor` filters `serving` rows out, so without this the front of the queue
 * reads "~0 min" through a 40-minute colour. The null-staff branch mirrors
 * `orderedFor`'s visibility rule defensively — `call_next` stamps
 * `staff_member_id = coalesce(staff_member_id, p_staff)`, so an unassigned
 * `serving` row should not occur.
 */
function servingMinutesFor(staffId: string | null, all: QueueEntry[]): number {
  return all
    .filter((e) => e.status === "serving" && (e.staffMemberId === staffId || e.staffMemberId == null))
    .reduce((sum, e) => sum + e.servingRemainingMinutes, 0);
}

/**
 * Minutes of work ahead of `id` inside an **already ordered** line. 0 when `id`
 * leads it or isn't in it. Shared by both branches of `etaMinutesFor` so the
 * "ahead" rule can only change in one place.
 */
function minutesAhead(id: string, line: QueueEntry[]): number {
  const index = line.findIndex((x) => x.id === id);
  if (index <= 0) return 0;
  return line.slice(0, index).reduce((sum, x) => sum + x.serviceMinutes, 0);
}

/**
 * Minutes until this entry's turn.
 *
 * With a specific barber it is exact: the work ahead in that barber's line plus
 * the remainder of their current cut.
 *
 * With no preference the shop's remaining work is spread across the barbers
 * actually **working the line** — not `barberCount` on its own. `barberCount` is
 * the employed roster (`is_active`/`deleted_at` only); it says nothing about who is
 * on shift, and dividing by it understated the wait — the unsafe direction —
 * whenever some employed barbers weren't on the floor.
 *
 * So the divisor is the distinct barbers *represented* in the active line
 * (`serving` rows, plus `waiting` rows with a barber), with two cases:
 *
 * - **At least one represented** → that count, capped at `barberCount`. This is
 *   the partially-staffed shop the rule exists for.
 * - **None represented** → nobody is known to be busy, so nobody is presumed
 *   idle either: the whole roster divides. An idle 2-barber shop with unassigned
 *   walk-ins must divide by 2; flooring to 1 would overstate the common quiet case.
 *
 * `serving` short-circuits to 0 rather than falling through: the orderings exclude
 * the entry itself, but the serving-remainder sums below do not, so without this
 * guard someone already in the chair is quoted their own remaining cut as their wait.
 */
export function etaMinutesFor(
  entry: QueueEntry,
  all: QueueEntry[],
  {
    barberCount = 1,
    blocks = null,
    staffIds = [],
    now,
  }: {
    barberCount?: number;
    /** `queue_blocks`; null (unknown, or an older database) keeps the estimate below. */
    blocks?: QueueBlock[] | null;
    staffIds?: string[];
    now?: Date;
  } = {},
): number {
  if (entry.status !== "waiting") return 0;
  if (blocks != null) {
    return queueSlotFor(entry, all, { blocks, staffIds, now })?.startMinutes ?? 0;
  }

  if (entry.staffMemberId != null) {
    const line = orderedFor(entry.staffMemberId, all);
    return minutesAhead(entry.id, line) + servingMinutesFor(entry.staffMemberId, all);
  }

  const line = orderedShopWide(all);
  const ahead = minutesAhead(entry.id, line);
  const serving = all
    .filter((x) => x.status === "serving")
    .reduce((sum, x) => sum + x.servingRemainingMinutes, 0);

  const rosterCap = barberCount < 1 ? 1 : barberCount;
  const barbersInLine = new Set(
    all
      .filter((x) => x.staffMemberId != null && isActiveQueueStatus(x.status))
      .map((x) => x.staffMemberId!),
  );
  const divisor =
    barbersInLine.size === 0
      ? rosterCap
      : Math.min(Math.max(barbersInLine.size, 1), rosterCap);

  // Integer ceiling — a wait is never rounded down.
  return Math.ceil((ahead + serving) / divisor);
}

/**
 * The id of the synthetic entry `queuePreview` appends. Never a server-issued
 * uuid, so it cannot collide with a real row.
 */
export const QUEUE_PREVIEW_GHOST_ID = "__queue_preview_ghost__";

/**
 * Position and wait for someone who has **not** joined — the "You'd be #4 · ~45
 * min" line in the join form.
 *
 * It works by appending a ghost entry and running the very same `positionOf` /
 * `etaMinutesFor` the live view runs a moment later. That is the point: it cannot
 * promise a figure the next screen contradicts.
 *
 * **The ghost's sort key comes from the line, not from the clock.** Real
 * `joinedAt` values are stamped by the server (`joined_at`'s column default), so a
 * ghost keyed off the browser clock sorts ahead of a real walk-in whenever the
 * device lags the server by more than the age of the newest waiting entry — and
 * under-promises the wait. Instead the ghost is defined to sort last among FIFO
 * walk-ins: one second after the latest `joinedAt` in the line, or a far-future
 * sentinel when the line is empty. Priority entries are untouched, since
 * `byPriorityThenFifo` puts them first regardless of join time.
 */
export function queuePreview({
  staffId,
  serviceMinutes,
  line,
  barberCount,
  blocks = null,
  staffIds = [],
  now,
}: {
  staffId: string | null;
  serviceMinutes: number;
  line: QueueEntry[];
  barberCount: number;
  blocks?: QueueBlock[] | null;
  staffIds?: string[];
  now?: Date;
}): QueueProjection {
  const latestJoin = line.reduce<number | null>(
    (max, e) => (max == null || e.joinedAt.getTime() > max ? e.joinedAt.getTime() : max),
    null,
  );
  const ghostJoinedAt =
    latestJoin == null ? new Date(Date.UTC(2100, 0, 1)) : new Date(latestJoin + 1000);

  const ghost: QueueEntry = {
    id: QUEUE_PREVIEW_GHOST_ID,
    businessId: line[0]?.businessId ?? "",
    staffMemberId: staffId,
    serviceId: null,
    customerProfileId: null,
    bookingId: null,
    customerName: null,
    status: "waiting",
    priorityAt: null,
    joinedAt: ghostJoinedAt,
    serviceMinutes,
    servingRemainingMinutes: 0,
    // Somebody about to join is by definition present, so the ghost never carries a hold —
    // which also keeps it ahead of anyone who has stepped out, exactly as the real join
    // would place them.
    deferredSecondsLeft: 0,
    businessName: null,
    // Nobody yet — this entry does not exist, so there is no profile to have joined.
    customerPhone: null,
    customerAvatarUrl: null,
  };

  const withGhost = [...line, ghost];
  const slot = blocks == null ? null : queueSlotFor(ghost, withGhost, { blocks, staffIds, now });
  return {
    position: positionOf(ghost, withGhost),
    etaMinutes: slot?.startMinutes ?? etaMinutesFor(ghost, withGhost, { barberCount }),
    notToday: slot?.notToday ?? false,
  };
}

/**
 * The shop-level figures behind the wait badge: heads waiting, and what someone
 * walking in right now with no barber preference would wait.
 *
 * The zero-minute service excludes the asker's own cut — this is the wait to be
 * *seated*, not to be finished.
 */
export function queueShopSummary({
  line,
  barberCount,
  blocks = null,
  staffIds = [],
  now,
}: {
  line: QueueEntry[];
  barberCount: number;
  blocks?: QueueBlock[] | null;
  staffIds?: string[];
  now?: Date;
}): QueueShopSummary {
  return {
    waiting: line.filter((e) => e.status === "waiting").length,
    etaMinutes: queuePreview({
      staffId: null,
      serviceMinutes: 0,
      line,
      barberCount,
      blocks,
      staffIds,
      now,
    }).etaMinutes,
  };
}

/* ---------------------------------------------------------------------------
 * The fixed day — a port of the app's `walkLine` (`tho/app/lib/data/models.dart`)
 * and the server's `private.queue_walk` (`20261211000001_queue_fixed_blocks.sql`).
 * The three are pinned by one F-table: `lib/queue-logic.test.ts` here,
 * `app/test/queue_breaks_test.dart` and `supabase/tests/queue_booking_unification_test.sql`
 * there. Keep the rows identical.
 * ------------------------------------------------------------------------- */

/**
 * The server's queue order — the five terms of `private.queue_front` since
 * `20260926000006`: stepped out last; bumped behind un-bumped, earliest bump
 * first (`bumped_at nulls first`); an appointment that is DUE first; then one
 * timeline of booked time or arrival; then arrival. `byPriorityThenFifo` above
 * is the older class rule and still orders the position; the walk needs the
 * server's own order to agree with `queue_walk` minute for minute.
 */
function walkOrder(now: Date): (a: QueueEntry, b: QueueEntry) => number {
  const at = now.getTime();
  return (a, b) => {
    const aHeld = isDeferred(a);
    const bHeld = isDeferred(b);
    if (aHeld !== bHeld) return aHeld ? 1 : -1;
    const aBump = a.bumpedAt?.getTime() ?? null;
    const bBump = b.bumpedAt?.getTime() ?? null;
    if ((aBump == null) !== (bBump == null)) return aBump == null ? -1 : 1;
    if (aBump != null && bBump != null && aBump !== bBump) return aBump - bBump;
    const aDue = a.priorityAt != null && at >= a.priorityAt.getTime();
    const bDue = b.priorityAt != null && at >= b.priorityAt.getTime();
    if (aDue !== bDue) return aDue ? -1 : 1;
    const byClaim =
      (a.priorityAt ?? a.joinedAt).getTime() - (b.priorityAt ?? b.joinedAt).getTime();
    if (byClaim !== 0) return byClaim;
    return a.joinedAt.getTime() - b.joinedAt.getTime();
  };
}

/** Minutes from `now` until the next Bhutan midnight (Asia/Thimphu, UTC+6, no DST). */
export function minutesToBhutanMidnight(now: Date): number {
  const local = now.getTime() + 6 * 3_600_000;
  const day = 86_400_000;
  const nextMidnight = Math.floor(local / day) * day + day;
  return Math.ceil((nextMidnight - local) / 60_000);
}

function endsIn(b: QueueBlock): number {
  return b.startsInMinutes + b.minutes;
}

/**
 * The earliest start at or after `cursor` where `minutes` of work overlaps none
 * of `blocks` — the rigid rule: a cut is never split around a booking, a break
 * or a lunch gap. A 0-minute probe counts as blocked by a block it sits inside.
 */
function firstFit(blocks: QueueBlock[], cursor: number, minutes: number): number {
  let t = cursor;
  let moved = true;
  while (moved) {
    moved = false;
    for (const b of blocks) {
      const overlaps =
        endsIn(b) > t &&
        (b.startsInMinutes < t + minutes || (minutes <= 0 && b.startsInMinutes <= t));
      if (overlaps) {
        t = endsIn(b);
        moved = true;
      }
    }
  }
  return t;
}

/**
 * The whole line walked through every barber's fixed day. Each barber starts at
 * what is left of the cut in their chair; waiting entries go in the server's
 * order, strictly; a named entry goes to its barber and an "Anyone" entry to the
 * barber who can START it earliest (ties: lower cursor, then lower staff id). An
 * entry named by a block's `entryId` is skipped — it is that block until its
 * booked time. `staffIds` is the active roster; without one, the barbers in the
 * line and blocks stand in, and failing those a single chair.
 */
export function walkLine({
  entries,
  blocks,
  staffIds = [],
  now = new Date(),
  dayEndMinutes,
}: {
  entries: QueueEntry[];
  blocks: QueueBlock[];
  staffIds?: string[];
  now?: Date;
  dayEndMinutes?: number;
}): Map<string, QueueWalkSlot> {
  const dayEnd = dayEndMinutes ?? minutesToBhutanMidnight(now);
  const set = new Set<string>(staffIds);
  if (staffIds.length === 0) {
    for (const e of entries) if (e.staffMemberId != null) set.add(e.staffMemberId);
    for (const b of blocks) if (b.staffMemberId != null) set.add(b.staffMemberId);
  }
  const roster = [...set].sort();
  if (roster.length === 0) roster.push("");

  const cursor = new Map<string, number>();
  for (const id of roster) {
    cursor.set(
      id,
      entries
        .filter((e) => e.status === "serving" && e.staffMemberId === id)
        .reduce((sum, e) => sum + e.servingRemainingMinutes, 0),
    );
  }
  const byStaff = new Map<string, QueueBlock[]>();
  for (const b of blocks) {
    if (b.staffMemberId == null) continue;
    const list = byStaff.get(b.staffMemberId) ?? [];
    list.push(b);
    byStaff.set(b.staffMemberId, list);
  }
  const skip = new Set(queueBlockOwners(entries, blocks, now).keys());
  const line = entries
    .filter((e) => e.status === "waiting" && !skip.has(e.id))
    .sort(walkOrder(now));

  const out = new Map<string, QueueWalkSlot>();
  for (const e of line) {
    const minutes = e.serviceMinutes;
    let staff: string;
    let start: number;
    if (e.staffMemberId != null) {
      staff = e.staffMemberId;
      if (!cursor.has(staff)) {
        roster.push(staff);
        cursor.set(staff, 0);
      }
      start = firstFit(byStaff.get(staff) ?? [], cursor.get(staff)!, minutes);
    } else {
      let best: string | null = null;
      let bestStart = 0;
      for (const id of roster) {
        const t = firstFit(byStaff.get(id) ?? [], cursor.get(id)!, minutes);
        if (
          best == null ||
          t < bestStart ||
          (t === bestStart && cursor.get(id)! < cursor.get(best)!)
        ) {
          best = id;
          bestStart = t;
        }
      }
      staff = best!;
      start = bestStart;
    }
    const finish = start + minutes;
    cursor.set(staff, finish);
    out.set(e.id, {
      staffMemberId: staff === "" ? null : staff,
      startMinutes: start,
      finishMinutes: finish,
      notToday: start + Math.max(minutes, 1) > dayEnd,
    });
  }
  return out;
}

/**
 * Which waiting entry each checked-in-appointment block stands for. A member's
 * `queue_blocks` names it (`entryId`); a customer's doesn't (`busy`, null
 * entry), so the entry is found the way the server made the block: same
 * barber, a booked time (`priorityAt`) where the block starts, within two
 * minutes (the start is floored to whole minutes; the device clock may drift).
 * Two bookings can't overlap on one chair, so the match is unambiguous.
 */
export function queueBlockOwners(
  entries: QueueEntry[],
  blocks: QueueBlock[],
  now: Date = new Date(),
): Map<string, QueueBlock> {
  const owners = new Map<string, QueueBlock>();
  for (const b of blocks) if (b.entryId != null) owners.set(b.entryId, b);
  for (const b of blocks) {
    if (b.entryId != null || b.staffMemberId == null) continue;
    if (b.kind !== "booking" && b.kind !== "busy") continue;
    const startsAt = now.getTime() + b.startsInMinutes * 60_000;
    const match = entries.find(
      (e) =>
        e.status === "waiting" &&
        e.priorityAt != null &&
        e.staffMemberId === b.staffMemberId &&
        !owners.has(e.id) &&
        Math.abs(e.priorityAt.getTime() - startsAt) <= 120_000,
    );
    if (match) owners.set(match.id, b);
  }
  return owners;
}

/**
 * `entry`'s place in `walkLine`, or — for a checked-in appointment not yet
 * due — its own block. Null for an entry that isn't waiting.
 */
export function queueSlotFor(
  entry: QueueEntry,
  all: QueueEntry[],
  {
    blocks,
    staffIds = [],
    now = new Date(),
    dayEndMinutes,
  }: { blocks: QueueBlock[]; staffIds?: string[]; now?: Date; dayEndMinutes?: number },
): QueueWalkSlot | null {
  if (entry.status !== "waiting") return null;
  const owners = queueBlockOwners(all.some((x) => x.id === entry.id) ? all : [...all, entry], blocks, now);
  const own = owners.get(entry.id);
  if (own) {
    const dayEnd = dayEndMinutes ?? minutesToBhutanMidnight(now);
    return {
      staffMemberId: own.staffMemberId,
      startMinutes: own.startsInMinutes,
      finishMinutes: endsIn(own),
      notToday: own.startsInMinutes + Math.max(own.minutes, 1) > dayEnd,
    };
  }
  return walkLine({ entries: all, blocks, staffIds, now, dayEndMinutes }).get(entry.id) ?? null;
}

/**
 * Legal owner transitions, mirroring the `set_queue_status` rules.
 *
 * Ported even though this app has no owner surface: the customer's view has to
 * agree with the transitions the server allows, and `done`/`no_show`/`left` being
 * terminal is what stops the live view polling forever.
 */
export function canOwnerQueueTransition(from: QueueStatus, to: QueueStatus): boolean {
  if (from === "serving") return to === "done" || to === "no_show";
  if (from === "waiting") return to === "no_show";
  return false;
}

/** A customer may leave only while still waiting — `leave_queue` enforces it too. */
export function canCustomerLeave(from: QueueStatus): boolean {
  return from === "waiting";
}

/** True once the entry has dropped out of the shop's active line for good. */
export function isTerminal(status: QueueStatus): boolean {
  return !isActiveQueueStatus(status);
}

/**
 * Whether this salon will take a place in line from this caller, right now.
 *
 * `unavailable` covers both halves of the gate — the plan and the owner's switch —
 * because an entitled salon that turned its queue off must not advertise a line
 * `join_queue` would refuse.
 *
 * `needs_scan` is **not** a failure: it is an instruction the customer can act on
 * by walking up to the counter, and it must not be phrased like the other one.
 */
export function queueLockState(
  business: Pick<Business, "plan" | "queueEnabled" | "queueJoinMode">,
  viaQr: boolean,
): QueueLockState {
  if (!runsQueue(business)) return "unavailable";
  if (queueIsQrOnly(business) && !viaQr) return "needs_scan";
  return "open";
}
