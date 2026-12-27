"use client";

import { useEffect, useImperativeHandle, useRef } from "react";
import { loadTurnstile, turnstileOptions, turnstileSiteKey, type TurnstileApi } from "@/lib/turnstile";

export type TurnstileHandle = {
  /** Spend the current token and fetch a fresh one — call after every code request. */
  reset(): void;
};

/**
 * One Cloudflare Turnstile widget (Managed mode, invisible unless it needs a click).
 *
 * The parent owns the token: `onToken` hands it over, `onError` says it is gone (`expired`,
 * `timeout`, or Turnstile's own code). A token is good for one `otp-ticket` call, so the
 * parent calls `reset()` through the ref as soon as it has spent one — by the time the 60 s
 * resend cooldown is over, a fresh token is usually already waiting.
 *
 * Without a configured site key it renders nothing and reports `missing_site_key`, which the
 * forms show as the CAPTCHA sentence rather than letting a send fail later for no stated
 * reason.
 */
export function Turnstile({
  ref,
  onToken,
  onError,
  siteKey = turnstileSiteKey(),
}: {
  ref?: React.Ref<TurnstileHandle>;
  onToken: (token: string) => void;
  onError: (code: string) => void;
  siteKey?: string;
}) {
  const container = useRef<HTMLDivElement>(null);
  const api = useRef<TurnstileApi | null>(null);
  const widgetId = useRef<string | null>(null);
  // Latest callbacks without re-rendering the widget whenever the parent re-renders.
  const callbacks = useRef({ onToken, onError });
  useEffect(() => {
    callbacks.current = { onToken, onError };
  });

  useImperativeHandle(ref, () => ({
    reset() {
      if (api.current && widgetId.current) api.current.reset(widgetId.current);
    },
  }));

  useEffect(() => {
    if (!siteKey) {
      callbacks.current.onError("missing_site_key");
      return;
    }
    let cancelled = false;
    loadTurnstile(document, window as { turnstile?: TurnstileApi })
      .then((turnstile) => {
        if (cancelled || !container.current) return;
        api.current = turnstile;
        widgetId.current =
          turnstile.render(
            container.current,
            turnstileOptions({
              siteKey,
              onToken: (token) => callbacks.current.onToken(token),
              onError: (code) => callbacks.current.onError(code),
            }),
          ) ?? null;
      })
      .catch(() => {
        if (!cancelled) callbacks.current.onError("script_unavailable");
      });
    return () => {
      cancelled = true;
      if (api.current && widgetId.current) api.current.remove(widgetId.current);
      widgetId.current = null;
    };
  }, [siteKey]);

  return <div ref={container} className="flex justify-center empty:hidden" />;
}
