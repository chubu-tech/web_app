/**
 * Cloudflare Turnstile — the CAPTCHA in front of every sign-in code (spec 2026-12-23 §6).
 *
 * **No package.** Turnstile is one script and three calls (`render`, `reset`, `remove`); a
 * wrapper library would be a dependency to keep current for less code than it replaces. The
 * shared widget is `components/auth/turnstile.tsx`; the app's WebView page is
 * `app/captcha/route.ts`, which builds its own few lines of HTML from `lib/captcha-page.ts`.
 *
 * What the token is for: the client trades it at the `otp-ticket` Edge Function for a one-use,
 * two-minute ticket, and the Send SMS hook refuses a code request that has no ticket. So a
 * token is spent on **every** code request — first send and each resend alike.
 */

export const TURNSTILE_SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js";

/** The `<script>` element's id, so a second widget on the page reuses the first load. */
const SCRIPT_ID = "cf-turnstile-script";

/**
 * The public site key. Empty — never `undefined` — when unset, so callers have one falsy
 * value to test. Inlined at `next build` because it is `NEXT_PUBLIC_`.
 *
 * Local development can use Cloudflare's documented test keys (`1x00000000000000000000AA`
 * always passes), which is what `.env.example` suggests.
 */
export function turnstileSiteKey(): string {
  return process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
}

export type TurnstileRenderOptions = {
  sitekey: string;
  callback: (token: string) => void;
  "error-callback"?: (code?: string) => boolean | void;
  "expired-callback"?: () => void;
  "timeout-callback"?: () => void;
  /** `interaction-only` keeps a Managed widget invisible unless it needs a click. */
  appearance?: "always" | "execute" | "interaction-only";
  action?: string;
};

export type TurnstileApi = {
  render(container: string | HTMLElement, options: TurnstileRenderOptions): string | undefined;
  reset(widgetId?: string): void;
  remove(widgetId: string): void;
};

type TurnstileWindow = { turnstile?: TurnstileApi };

let pending: Promise<TurnstileApi> | null = null;

/**
 * Load the script once (explicit rendering), resolving with `window.turnstile`.
 *
 * Takes `document` and `window` as arguments so it can be tested without a DOM. A failed load
 * rejects with `script_unavailable` and forgets itself, so the next attempt tries again rather
 * than inheriting the failure for the life of the tab.
 */
export function loadTurnstile(
  doc: Pick<Document, "getElementById" | "createElement" | "head">,
  win: TurnstileWindow,
): Promise<TurnstileApi> {
  if (win.turnstile) return Promise.resolve(win.turnstile);
  if (pending && doc.getElementById(SCRIPT_ID)) return pending;

  pending = new Promise<TurnstileApi>((resolve, reject) => {
    const script = doc.createElement("script");
    script.id = SCRIPT_ID;
    script.src = `${TURNSTILE_SCRIPT_URL}?render=explicit`;
    script.async = true;
    script.addEventListener("load", () => {
      if (win.turnstile) resolve(win.turnstile);
      else {
        pending = null;
        reject(new Error("script_unavailable"));
      }
    });
    script.addEventListener("error", () => {
      pending = null;
      reject(new Error("script_unavailable"));
    });
    doc.head.appendChild(script);
  });
  return pending;
}

/**
 * The render options for one widget: a token, or an error code. Expiry and timeout count as
 * errors (`expired`, `timeout`) because either way the token in hand is no longer usable —
 * the same codes the `/captcha` page posts to the app.
 */
export function turnstileOptions({
  siteKey,
  onToken,
  onError,
  appearance = "interaction-only",
}: {
  siteKey: string;
  onToken: (token: string) => void;
  onError: (code: string) => void;
  appearance?: TurnstileRenderOptions["appearance"];
}): TurnstileRenderOptions {
  return {
    sitekey: siteKey,
    appearance,
    callback: onToken,
    "error-callback": (code) => {
      onError(code || "unknown");
      // Handled: Turnstile otherwise logs the error as uncaught.
      return true;
    },
    "expired-callback": () => onError("expired"),
    "timeout-callback": () => onError("timeout"),
  };
}
