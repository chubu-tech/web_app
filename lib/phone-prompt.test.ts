import { describe, expect, it, vi } from "vitest";

import {
  PHONE_REASK_DAYS,
  fetchPhonePromptedAt,
  markPhonePrompted,
  phoneBannerShown,
  shouldAskForPhone,
  verifiedPhoneE164,
  verifiedPhoneOf,
} from "./phone-prompt";

const now = new Date("2026-12-23T10:00:00Z");
const daysAgo = (d: number) => new Date(now.getTime() - d * 86_400_000);
const emailUser = { phone: "", phone_confirmed_at: null };
const phoneUser = { phone: "97517123456", phone_confirmed_at: "2026-12-01T00:00:00Z" };

describe("shouldAskForPhone (customer sheet)", () => {
  it("re-asks after 7 days (D22)", () => {
    expect(PHONE_REASK_DAYS).toBe(7);
  });

  it("asks an email customer who was never asked", () => {
    expect(shouldAskForPhone({ role: "customer", user: emailUser, promptedAt: null, now })).toBe(true);
  });

  it("does not ask again within 7 days of 'Not now'", () => {
    expect(shouldAskForPhone({ role: "customer", user: emailUser, promptedAt: daysAgo(1), now })).toBe(false);
    expect(shouldAskForPhone({ role: "customer", user: emailUser, promptedAt: daysAgo(6.9), now })).toBe(false);
  });

  it("asks again once 7 days have passed", () => {
    expect(shouldAskForPhone({ role: "customer", user: emailUser, promptedAt: daysAgo(7), now })).toBe(true);
    expect(shouldAskForPhone({ role: "customer", user: emailUser, promptedAt: daysAgo(30), now })).toBe(true);
  });

  it("never asks someone with a verified phone", () => {
    expect(shouldAskForPhone({ role: "customer", user: phoneUser, promptedAt: null, now })).toBe(false);
  });

  it("never asks owners or staff — they get the banner", () => {
    expect(shouldAskForPhone({ role: "owner", user: emailUser, promptedAt: null, now })).toBe(false);
    expect(shouldAskForPhone({ role: "staff", user: emailUser, promptedAt: null, now })).toBe(false);
  });

  it("does not ask when the record could not be read (column not there yet)", () => {
    expect(shouldAskForPhone({ role: "customer", user: emailUser, promptedAt: "unknown", now })).toBe(false);
  });
});

describe("phoneBannerShown (owner / staff)", () => {
  it("shows for an owner or stylist without a verified phone", () => {
    expect(phoneBannerShown(emailUser)).toBe(true);
    expect(phoneBannerShown({ phone: "97517123456", phone_confirmed_at: null })).toBe(true);
  });

  it("is gone once the phone is verified", () => {
    expect(phoneBannerShown(phoneUser)).toBe(false);
  });
});

describe("verifiedPhoneOf", () => {
  it("is the display form of a verified number, else null", () => {
    expect(verifiedPhoneOf(phoneUser)).toBe("+975 17 12 34 56");
    expect(verifiedPhoneOf(emailUser)).toBeNull();
  });
});

describe("fetchPhonePromptedAt", () => {
  const client = (answer: { data: unknown; error: unknown }) => {
    const q = {
      select: vi.fn(() => q),
      eq: vi.fn(() => q),
      maybeSingle: vi.fn(async () => answer),
    };
    return { client: { from: vi.fn(() => q) } as never, q };
  };

  it("reads the caller's own row", async () => {
    const { client: c, q } = client({ data: { phone_prompted_at: "2026-12-20T00:00:00Z" }, error: null });
    const at = await fetchPhonePromptedAt(c, "u1");
    expect(q.select).toHaveBeenCalledWith("phone_prompted_at");
    expect(q.eq).toHaveBeenCalledWith("id", "u1");
    expect(at).toEqual(new Date("2026-12-20T00:00:00Z"));
  });

  it("null when never asked", async () => {
    const { client: c } = client({ data: { phone_prompted_at: null }, error: null });
    expect(await fetchPhonePromptedAt(c, "u1")).toBeNull();
  });

  it("'unknown' on an error, so nobody is nagged on every page", async () => {
    const { client: c } = client({ data: null, error: { code: "42703" } });
    expect(await fetchPhonePromptedAt(c, "u1")).toBe("unknown");
  });
});

describe("markPhonePrompted", () => {
  it("calls mark_phone_prompted with no arguments", async () => {
    const rpc = vi.fn(async () => ({ data: "2026-12-23T10:00:00Z", error: null }));
    await markPhonePrompted({ rpc } as never);
    expect(rpc).toHaveBeenCalledWith("mark_phone_prompted");
  });

  it("swallows a failure: a dismissal must never trap anyone in the sheet", async () => {
    const rpc = vi.fn(async () => ({ data: null, error: { message: "x" } }));
    await expect(markPhonePrompted({ rpc } as never)).resolves.toBeUndefined();
  });
});

describe("verifiedPhoneE164 (the new salon's default number, QA Q2)", () => {
  it("is the verified number in E.164", () => {
    expect(verifiedPhoneE164(phoneUser)).toBe("+97517123456");
    expect(verifiedPhoneE164({ phone: "+97577123456", phone_confirmed_at: "2026-12-01T00:00:00Z" })).toBe(
      "+97577123456",
    );
  });

  it("is null without a verified phone", () => {
    expect(verifiedPhoneE164(emailUser)).toBeNull();
    expect(verifiedPhoneE164({ phone: "97517123456", phone_confirmed_at: null })).toBeNull();
    expect(verifiedPhoneE164(null)).toBeNull();
  });
});
