import { TURNSTILE_SCRIPT_URL } from "./turnstile";

/**
 * The page the Tho app opens in a WebView before it asks for a sign-in code
 * (`https://bhutansalons.com/captcha`, contract "CAPTCHA page").
 *
 * **A few lines of HTML, not a React page**, and on purpose. Served from a route handler it
 * skips the root layout entirely: no fonts, no analytics tag, no Next runtime, nothing that
 * could set a cookie or slow the sheet down on a mobile link. `proxy.ts` excludes the path
 * too, so no session refresh ever runs on it.
 *
 * The bridge is one-way: on success the token, on failure `"error:<code>"` (Turnstile's own
 * error code, or `expired` / `timeout`), both through the app's `ThoCaptcha` JavaScript
 * channel when it exists. In a plain browser there is no channel and the widget simply shows.
 */

/** JSON is valid JavaScript; `<` is escaped so the value can never close the `<script>`. */
function jsString(value: string): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

/**
 * The inline script. It refers only to `window`, so a test can run it against a stand-in.
 * Plain ES5: some Android WebViews in use are old.
 */
export function captchaBridgeScript(siteKey: string): string {
  return `(function () {
  var KEY = ${jsString(siteKey)};
  function post(message) {
    try {
      var channel = window.ThoCaptcha;
      if (channel && typeof channel.postMessage === "function") channel.postMessage(message);
    } catch (e) {}
  }
  window.onThoTurnstileScriptError = function () { post("error:script_unavailable"); };
  window.onThoTurnstileLoad = function () {
    if (!KEY) { post("error:missing_site_key"); return; }
    window.turnstile.render("#tho-captcha", {
      sitekey: KEY,
      callback: function (token) { post(token); },
      "error-callback": function (code) { post("error:" + (code || "unknown")); return true; },
      "expired-callback": function () { post("error:expired"); },
      "timeout-callback": function () { post("error:timeout"); }
    });
  };
})();`;
}

export function captchaPageHtml(siteKey: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="referrer" content="strict-origin">
<title>Tho · Quick check</title>
<style>
  html, body { margin: 0; height: 100%; background: #ffffff; }
  body { display: flex; align-items: center; justify-content: center;
         font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
  #tho-captcha { min-height: 65px; }
</style>
<script>${captchaBridgeScript(siteKey)}</script>
<script src="${TURNSTILE_SCRIPT_URL}?render=explicit&amp;onload=onThoTurnstileLoad" async defer onerror="window.onThoTurnstileScriptError()"></script>
</head>
<body>
<div id="tho-captcha"></div>
</body>
</html>
`;
}
