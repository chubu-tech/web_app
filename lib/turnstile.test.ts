import { afterEach, describe, expect, it, vi } from "vitest";

import { TURNSTILE_SCRIPT_URL, loadTurnstile, turnstileSiteKey } from "./turnstile";

afterEach(() => {
  vi.unstubAllEnvs();
});

/** Just enough of `document` for the loader: one `<head>`, `getElementById`, `createElement`. */
function fakeDom() {
  const appended: Record<string, unknown>[] = [];
  const byId = new Map<string, Record<string, unknown>>();
  const listeners = new Map<string, () => void>();
  const doc = {
    getElementById: (id: string) => byId.get(id) ?? null,
    createElement: () => {
      const el: Record<string, unknown> = {
        addEventListener: (type: string, fn: () => void) => listeners.set(type, fn),
      };
      return el;
    },
    head: {
      appendChild: (el: Record<string, unknown>) => {
        appended.push(el);
        if (typeof el.id === "string") byId.set(el.id, el);
        return el;
      },
    },
  };
  return { doc, appended, fire: (type: string) => listeners.get(type)?.() };
}

describe("turnstileSiteKey", () => {
  it("reads NEXT_PUBLIC_TURNSTILE_SITE_KEY", () => {
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "0xKEY");
    expect(turnstileSiteKey()).toBe("0xKEY");
  });

  it("is empty, not undefined, when unset", () => {
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "");
    expect(turnstileSiteKey()).toBe("");
  });
});

describe("loadTurnstile", () => {
  it("adds the explicit-render script once and resolves with window.turnstile", async () => {
    const { doc, appended, fire } = fakeDom();
    const win: { turnstile?: unknown } = {};
    const first = loadTurnstile(doc as never, win as never);
    const second = loadTurnstile(doc as never, win as never);
    expect(appended).toHaveLength(1);
    expect(appended[0].src).toBe(`${TURNSTILE_SCRIPT_URL}?render=explicit`);
    expect(appended[0].async).toBe(true);

    const api = { render: vi.fn() };
    win.turnstile = api;
    fire("load");
    await expect(first).resolves.toBe(api);
    await expect(second).resolves.toBe(api);
  });

  it("resolves at once when the script is already there", async () => {
    const { doc, appended } = fakeDom();
    const api = { render: vi.fn() };
    await expect(loadTurnstile(doc as never, { turnstile: api } as never)).resolves.toBe(api);
    expect(appended).toHaveLength(0);
  });

  it("rejects when the script fails to load", async () => {
    const { doc, fire } = fakeDom();
    const pending = loadTurnstile(doc as never, {} as never);
    fire("error");
    await expect(pending).rejects.toThrow("script_unavailable");
  });
});

describe("turnstileOptions", () => {
  it("maps the widget's callbacks onto token / error, with expiry and timeout as errors", async () => {
    const { turnstileOptions } = await import("./turnstile");
    const got: string[] = [];
    const opts = turnstileOptions({
      siteKey: "0xK",
      onToken: (t) => got.push(`token:${t}`),
      onError: (code) => got.push(`error:${code}`),
    });
    expect(opts.sitekey).toBe("0xK");
    expect(opts.appearance).toBe("interaction-only");
    opts.callback("abc");
    expect(opts["error-callback"]!("300010")).toBe(true);
    opts["error-callback"]!();
    opts["expired-callback"]!();
    opts["timeout-callback"]!();
    expect(got).toEqual([
      "token:abc",
      "error:300010",
      "error:unknown",
      "error:expired",
      "error:timeout",
    ]);
  });
});
