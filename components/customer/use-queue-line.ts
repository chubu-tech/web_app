"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fetchActiveLine, fetchQueueBlocks } from "@/lib/api/queue";
import { createClient } from "@/lib/supabase/client";
import type { QueueBlock, QueueEntry } from "@/lib/types/queue";
import { usePollTick } from "./use-poll";

/**
 * The shop's active line, kept fresh while the page is open.
 *
 * Two callers with two cadences, mirroring the app: the join form polls every
 * **10s** (nobody there is watching for a turn — they are deciding whether the wait
 * is worth it) and the live position view every **4s**.
 *
 * Three things this has to get right:
 *
 * 1. **`line: null` means "we don't know", not "the line is empty".** A failed read
 *    and an empty shop must stay distinguishable all the way to the badge, or a
 *    permission error renders as "walk straight in". `loaded` is what tells them
 *    apart on the *first* read; after that a failure keeps the last good numbers,
 *    because a poll must never blank figures that are on screen.
 * 2. **A hidden tab does not poll**, and returning to it refreshes at once — see
 *    `usePollTick`, which owns the timing for every polling surface in the app.
 * 3. **It stops for good when there is nothing left to watch.** `watchEntryId` is
 *    the entry the caller cares about; once a *successful* read no longer contains
 *    it, that place is served, given up or marked no-show, and polling ends — a tab
 *    regaining focus must not resurrect the timer.
 *
 *    **The stop lives here rather than in the caller**, and that is the fix for a
 *    real bug: the position view first derived "terminal" from the line *after*
 *    calling this hook, which meant it rendered the done state while the hook
 *    happily kept polling. A row put back into the line was picked straight back
 *    up. The condition has to be evaluated where the data arrives.
 *
 *    Deliberately an id rather than a predicate: a callback would change identity
 *    every render, and keeping it in a ref would mean mutating that ref during
 *    render. A plain string is a dependency the effect can hold honestly. Callers
 *    watching the *shop* rather than one place (the join form) simply omit it.
 *
 * It also reads the shop's **fixed blocks** (`queue_blocks`, release 1.8.0) so the
 * wait walks around today's bookings, breaks and hours. `blocks: null` means "walk
 * without them" — the estimate this app always showed — and is what a database
 * from before 1.8.0 gives: a PGRST202 answer stops the hook asking again, so an
 * old backend costs one 404 per page, not one per poll. Any other failure keeps
 * the last good blocks and is retried on the next refresh.
 */
export function useQueueLine({
  businessId,
  intervalMs,
  initial = null,
  paused = false,
  watchEntryId,
}: {
  businessId: string;
  intervalMs: number;
  /** A server-read snapshot, so the first paint has numbers rather than a dash. */
  initial?: QueueEntry[] | null;
  paused?: boolean;
  /** Stop once this entry leaves the active line. Omit to poll the shop indefinitely. */
  watchEntryId?: string;
}): {
  line: QueueEntry[] | null;
  loaded: boolean;
  stopped: boolean;
  /** Today's fixed blocks, or null to keep the plain estimate. See above. */
  blocks: QueueBlock[] | null;
  /**
   * Re-read now, without waiting for the next tick.
   *
   * For the moment straight after a write of the caller's own — stepping out, coming back.
   * The line those writes change is this one, and four seconds of a card that still says
   * the opposite of what the customer just did reads as the tap not having landed.
   *
   * A re-read rather than an optimistic patch on purpose: the hold is a **sort term the
   * whole line reads**, so one row changing moves other people's positions too. Patching
   * the one row would leave the rest of the list disagreeing with it until the next poll.
   */
  refresh: () => void;
} {
  const [state, setState] = useState<{
    line: QueueEntry[] | null;
    loaded: boolean;
    stopped: boolean;
  }>(() => ({
    line: initial,
    loaded: initial != null,
    // A server snapshot that already lacks the entry is as good as a poll saying so.
    stopped: initial != null && watchEntryId != null && !hasEntry(initial, watchEntryId),
  }));
  // Bumped by `refresh`. A plain counter in the effect's deps is the whole mechanism —
  // the same shape `tick` already is, so the two paths cannot behave differently.
  const [nonce, setNonce] = useState(0);
  const refresh = useCallback(() => setNonce((n) => n + 1), []);
  const [blocks, setBlocks] = useState<QueueBlock[] | null>(null);
  // Set only when `queue_blocks` doesn't exist (PGRST202): an older database.
  const blocksUnavailable = useRef(false);

  const halted = paused || state.stopped;
  const tick = usePollTick(intervalMs, halted);

  useEffect(() => {
    if (halted) return;
    let live = true;
    const supabase = createClient();
    if (!blocksUnavailable.current) {
      void fetchQueueBlocks(supabase, businessId).then(({ blocks: next, rpcMissing }) => {
        if (rpcMissing) {
          blocksUnavailable.current = true;
          if (live) setBlocks(null);
          return;
        }
        // A transient failure keeps the last good blocks, like the line itself.
        if (live && next != null) setBlocks(next);
      });
    }
    fetchActiveLine(supabase, businessId)
      .then((line) => {
        if (!live) return;
        setState({
          line,
          loaded: true,
          stopped: watchEntryId != null && !hasEntry(line, watchEntryId),
        });
      })
      .catch(() => {
        // Only the very first read may show "unknown"; later failures keep the
        // last good line rather than replacing real numbers with a dash. A failed
        // read is never grounds for stopping — that would tell someone still
        // standing in the shop that their turn had finished.
        if (live) setState((prev) => (prev.loaded ? prev : { ...prev, loaded: true }));
      });
    return () => {
      live = false;
    };
  }, [businessId, tick, nonce, halted, watchEntryId]);

  return { ...state, blocks, refresh };
}

function hasEntry(line: QueueEntry[], id: string): boolean {
  return line.some((e) => e.id === id);
}
