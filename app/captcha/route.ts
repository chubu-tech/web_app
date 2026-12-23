import { captchaPageHtml } from "@/lib/captcha-page";
import { turnstileSiteKey } from "@/lib/turnstile";

/**
 * `GET /captcha` — the Turnstile page the app shows in a WebView before it asks for a code.
 *
 * A route handler rather than a page so that none of the root layout comes with it; see
 * `lib/captcha-page.ts`. No cookie is read or written here, and `proxy.ts` skips the path.
 */
export function GET(): Response {
  return new Response(captchaPageHtml(turnstileSiteKey()), {
    headers: {
      "content-type": "text/html; charset=utf-8",
      // Short: the only thing that changes is the site key, and a rotated key should reach
      // phones within minutes.
      "cache-control": "public, max-age=300",
      "x-robots-tag": "noindex, nofollow",
    },
  });
}
