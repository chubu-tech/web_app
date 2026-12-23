import { afterEach, describe, expect, it, vi } from "vitest";

import { GET } from "./route";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("GET /captcha", () => {
  it("serves the standalone HTML page with the configured site key", async () => {
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "0xSITE");
    const res = GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/html");
    const body = await res.text();
    expect(body).toContain('"0xSITE"');
    expect(body).toContain('id="tho-captcha"');
  });

  it("sets no cookie and asks not to be indexed", () => {
    const res = GET();
    expect(res.headers.get("set-cookie")).toBeNull();
    expect(res.headers.get("x-robots-tag")).toContain("noindex");
  });
});
