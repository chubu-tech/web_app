import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { saveContactPhone } from "./contact-phone";

function fake(user: Record<string, unknown> | null) {
  const or = vi.fn(async () => ({ error: null }));
  const update = vi.fn(() => ({ eq: () => ({ or }) }));
  const client = {
    auth: { getUser: async () => ({ data: { user }, error: null }) },
    from: () => ({ update }),
  } as unknown as SupabaseClient;
  return { client, update, or };
}

describe("saveContactPhone", () => {
  it("saves the number from sign-up as E.164, only when the profile has none", async () => {
    const f = fake({ id: "u", user_metadata: { contact_phone: "+97517123456" } });
    await saveContactPhone(f.client);
    expect(f.update).toHaveBeenCalledWith({ phone: "+97517123456" });
    expect(f.or).toHaveBeenCalledWith("phone.is.null,phone.eq.");
  });

  it("what was just typed beats an earlier attempt's number", async () => {
    const f = fake({ id: "u", user_metadata: { contact_phone: "+97517123456" } });
    await saveContactPhone(f.client, "77654321");
    expect(f.update).toHaveBeenCalledWith({ phone: "+97577654321" });
  });

  it("writes nothing for a guest, nobody, or no number", async () => {
    for (const u of [null, { id: "g", is_anonymous: true }, { id: "u", user_metadata: {} }]) {
      const f = fake(u);
      await saveContactPhone(f.client);
      expect(f.update).not.toHaveBeenCalled();
    }
  });
});
