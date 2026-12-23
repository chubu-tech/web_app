import { describe, expect, it, vi } from "vitest";

import { captchaBridgeScript, captchaPageHtml } from "./captcha-page";
import { TURNSTILE_SCRIPT_URL } from "./turnstile";

type RenderOptions = Record<string, (arg?: string) => unknown> & { sitekey?: unknown };

/** Run the page's inline script against a stand-in `window`, then fire Turnstile's onload. */
function boot(siteKey: string, withChannel: boolean) {
  const posted: string[] = [];
  let options: RenderOptions | null = null;
  let target: unknown = null;
  const win: Record<string, unknown> = {
    turnstile: {
      render: vi.fn((el: unknown, opts: RenderOptions) => {
        target = el;
        options = opts;
        return "widget-1";
      }),
    },
  };
  if (withChannel) win.ThoCaptcha = { postMessage: (m: string) => posted.push(m) };

  new Function("window", captchaBridgeScript(siteKey))(win);
  (win.onThoTurnstileLoad as () => void)();
  return { win, posted, options: () => options as RenderOptions | null, target: () => target };
}

describe("captchaPageHtml", () => {
  it("renders one widget container and loads Turnstile explicitly", () => {
    const html = captchaPageHtml("0x4AAAAsitekey");
    expect(html.startsWith("<!DOCTYPE html>")).toBe(true);
    expect(html).toContain('id="tho-captcha"');
    expect(html).toContain(`${TURNSTILE_SCRIPT_URL}?render=explicit&amp;onload=onThoTurnstileLoad`);
    expect(html).toContain('"0x4AAAAsitekey"');
    // A WebView page, not a search result.
    expect(html).toContain('name="robots" content="noindex');
  });

  it("cannot be broken out of by the site key", () => {
    const html = captchaPageHtml("</script><script>alert(1)</script>");
    expect(html).not.toContain("</script><script>alert(1)");
  });

  it("sets no cookies and reads no storage", () => {
    const html = captchaPageHtml("k");
    expect(html).not.toMatch(/document\.cookie|localStorage|sessionStorage/);
  });
});

describe("captchaBridgeScript", () => {
  it("renders the Managed widget with the site key", () => {
    const { options, target } = boot("site-key-1", true);
    expect(target()).toBe("#tho-captcha");
    expect(options()?.sitekey).toBe("site-key-1");
  });

  it("posts the token to ThoCaptcha when the app's channel exists", () => {
    const { options, posted } = boot("k", true);
    options()!.callback("token-abc");
    expect(posted).toEqual(["token-abc"]);
  });

  it("posts errors as error:<code>, including expiry and timeout", () => {
    const { options, posted } = boot("k", true);
    options()!["error-callback"]("110200");
    options()!["expired-callback"]();
    options()!["timeout-callback"]();
    options()!["error-callback"]();
    expect(posted).toEqual(["error:110200", "error:expired", "error:timeout", "error:unknown"]);
  });

  it("works in a plain browser with no channel — it just shows the widget", () => {
    const { options, posted } = boot("k", false);
    expect(() => options()!.callback("t")).not.toThrow();
    expect(() => options()!["error-callback"]("x")).not.toThrow();
    expect(posted).toEqual([]);
  });

  it("reports a missing site key instead of rendering nothing", () => {
    const { win, posted } = boot("", true);
    expect((win.turnstile as { render: ReturnType<typeof vi.fn> }).render).not.toHaveBeenCalled();
    expect(posted).toEqual(["error:missing_site_key"]);
  });

  it("reports a script that never loaded", () => {
    const posted: string[] = [];
    const win: Record<string, unknown> = {
      ThoCaptcha: { postMessage: (m: string) => posted.push(m) },
    };
    new Function("window", captchaBridgeScript("k"))(win);
    (win.onThoTurnstileScriptError as () => void)();
    expect(posted).toEqual(["error:script_unavailable"]);
  });
});
