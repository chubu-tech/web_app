import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { toQueueEntry } from "./mappers";
import { fetchQueueBlocks, joinQueueAnyway, toQueueBlock } from "./queue";

/** Just enough client for one `rpc` call. */
function client(result: { data?: unknown; error?: unknown } | Error) {
  const rpc = vi.fn(async () => {
    if (result instanceof Error) throw result;
    return { data: result.data ?? null, error: result.error ?? null };
  });
  return { supabase: { rpc } as unknown as SupabaseClient, rpc };
}

describe("fetchQueueBlocks", () => {
  it("maps queue_blocks rows, flooring the start to whole minutes", async () => {
    const { supabase, rpc } = client({
      data: [
        { staff_member_id: "s1", starts_in_secs: 119, minutes: 45, kind: "booking", entry_id: "q1" },
        { staff_member_id: "s2", starts_in_secs: 0, minutes: 600, kind: "off", entry_id: null },
      ],
    });
    expect(await fetchQueueBlocks(supabase, "b1")).toEqual({
      blocks: [
        { staffMemberId: "s1", startsInMinutes: 1, minutes: 45, kind: "booking", entryId: "q1" },
        { staffMemberId: "s2", startsInMinutes: 0, minutes: 600, kind: "off", entryId: null },
      ],
      rpcMissing: false,
    });
    expect(rpc).toHaveBeenCalledWith("queue_blocks", { p_business: "b1" });
  });

  it("is null on a database without the RPC (before 1.8.0), so the old estimate stands", async () => {
    const { supabase } = client({
      error: { code: "PGRST202", message: "Could not find the function public.queue_blocks" },
    });
    expect(await fetchQueueBlocks(supabase, "b1")).toEqual({ blocks: null, rpcMissing: true });
  });

  it("is a transient null on any other refusal or a thrown fetch, never an exception", async () => {
    expect(await fetchQueueBlocks(client({ error: { code: "42501" } }).supabase, "b1")).toEqual({
      blocks: null,
      rpcMissing: false,
    });
    expect(await fetchQueueBlocks(client(new Error("offline")).supabase, "b1")).toEqual({
      blocks: null,
      rpcMissing: false,
    });
  });

  it("keeps a customer's busy kind", () => {
    expect(toQueueBlock({ staff_member_id: "s1", starts_in_secs: 0, minutes: 5, kind: "busy" }).kind).toBe("busy");
  });

  it("an unknown kind reads as a break", () => {
    expect(toQueueBlock({ staff_member_id: "s1", starts_in_secs: 60, minutes: 5, kind: "x" }).kind)
      .toBe("break");
  });
});

describe("joinQueueAnyway", () => {
  it("calls join_queue_anyway with the four named arguments and no via-QR flag", async () => {
    const { supabase, rpc } = client({
      data: [{ id: "q9", business_id: "b1", status: "waiting", joined_at: "2027-03-08T04:00:00Z" }],
    });
    const e = await joinQueueAnyway(supabase, {
      businessId: "b1",
      staffId: null,
      serviceId: "svc",
      name: "Dorji",
    });
    expect(e.id).toBe("q9");
    expect(rpc).toHaveBeenCalledWith("join_queue_anyway", {
      p_business: "b1",
      p_staff: null,
      p_service: "svc",
      p_name: "Dorji",
    });
  });

  it("rethrows the server's refusal", async () => {
    const { supabase } = client({ error: { code: "42501", message: "not authorized" } });
    await expect(
      joinQueueAnyway(supabase, { businessId: "b1", staffId: null, serviceId: null }),
    ).rejects.toMatchObject({ code: "42501" });
  });
});

describe("toQueueEntry bumpedAt", () => {
  const row = { id: "q", business_id: "b", status: "waiting", joined_at: "2027-03-08T04:00:00Z" };
  it("reads bumped_at, or derives it from queue_active_line's bumped_secs_ago, else null", () => {
    expect(toQueueEntry({ ...row, bumped_at: "2027-03-08T04:05:00Z" }).bumpedAt).toEqual(
      new Date("2027-03-08T04:05:00Z"),
    );
    const before = Date.now();
    const derived = toQueueEntry({ ...row, bumped_secs_ago: 60 }).bumpedAt!.getTime();
    expect(derived).toBeLessThanOrEqual(before - 59_000);
    expect(toQueueEntry(row).bumpedAt).toBeNull();
  });
});
