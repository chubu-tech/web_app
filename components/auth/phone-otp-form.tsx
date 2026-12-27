"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { BhutanPhoneField } from "@/components/ui/bhutan-phone-field";
import { Field } from "@/components/ui/field";
import { Icons, IconSize } from "@/components/ui/icons";
import { Turnstile, type TurnstileHandle } from "@/components/auth/turnstile";
import { toE164 } from "@/lib/bhutan-phone";
import {
  C_CAPTCHA,
  C_NEVER_ASKS,
  OTP_LENGTH,
  codeError,
  fetchOtpLadder,
  formatCountdown,
  formatPhoneForDisplay,
  phoneAuthErrorMessage,
  resendLabel,
  secondsLeft,
  whatsappFirst,
  type OtpChannel,
} from "@/lib/phone-auth";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

/** How long a send waits for Turnstile before giving up with the CAPTCHA sentence. */
const CAPTCHA_WAIT_MS = 30_000;

/**
 * The two-step phone form: a Bhutan mobile number, then the 8-digit code. A port of the app's
 * `PhoneOtpForm`, shared by sign-in, create account, the guest wall and adding a phone.
 *
 * The hosts differ only in what sending and checking mean, so those are callbacks; this owns
 * the steps, the CAPTCHA token, the 60 s resend cooldown and the error copy. Both callbacks
 * get the number in E.164 and report failure by throwing — the throw becomes a sentence via
 * `phoneAuthErrorMessage` and the step does not change.
 *
 * **Every code request spends one Turnstile token** (it buys the `otp-ticket`), so the widget
 * stays mounted on both steps and is reset after each send; by the time the cooldown ends a
 * fresh token is normally waiting. A send pressed before the token arrives waits for it, up
 * to 30 s.
 */
export function PhoneOtpForm({
  onSend,
  onVerify,
  beforeSend,
  onCodeStepChanged,
  fields,
  sendLabel = "Send code",
  verifyLabel = "Verify",
  addingToAccount = false,
}: {
  /** Ask for a code. `captchaToken` is fresh and unspent. Called again by resend. */
  onSend: (phone: string, captchaToken: string) => Promise<void>;
  /** Check the code; the host decides what success looks like. */
  onVerify: (phone: string, code: string) => Promise<void>;
  /** The host's own fields, judged in the same pass as the number. False stops the send. */
  beforeSend?: () => boolean;
  /** True once a code has gone out; false after "Change number". */
  onCodeStepChanged?: (onCodeStep: boolean) => void;
  /** The host's fields (a name, the role), shown above the number on the first step only. */
  fields?: React.ReactNode;
  sendLabel?: string;
  verifyLabel?: string;
  /** A signed-in account adding a mobile — changes only the wording of `phone_exists`. */
  addingToAccount?: boolean;
}) {
  const [local, setLocal] = useState("");
  const [showPhoneError, setShowPhoneError] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [codeProblem, setCodeProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [sentAt, setSentAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [resends, setResends] = useState(0);
  const [ladder, setLadder] = useState<OtpChannel[]>(["sms"]);

  const turnstile = useRef<TurnstileHandle>(null);
  const token = useRef<string | null>(null);
  const captchaFailure = useRef<string | null>(null);
  /** A send waiting for its token: the number, and whether it is a resend. */
  const waiting = useRef<{ phone: string; resend: boolean } | null>(null);
  const waitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let live = true;
    void fetchOtpLadder(createClient()).then((l) => {
      if (live) setLadder(l);
    });
    return () => {
      live = false;
    };
  }, []);

  const left = secondsLeft(sentAt, now);
  useEffect(() => {
    if (left <= 0) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [left]);

  useEffect(
    () => () => {
      if (waitTimer.current) clearTimeout(waitTimer.current);
    },
    [],
  );

  function stopWaiting() {
    waiting.current = null;
    if (waitTimer.current) clearTimeout(waitTimer.current);
    waitTimer.current = null;
  }

  async function dispatch(phone: string, resend: boolean) {
    const spent = token.current;
    if (!spent) return;
    // One token, one ticket: drop it and start fetching the next one straight away.
    token.current = null;
    turnstile.current?.reset();
    try {
      await onSend(phone, spent);
      setSentTo(phone);
      setSentAt(Date.now());
      setNow(Date.now());
      setCode("");
      setCodeProblem(null);
      if (resend) {
        setResends((n) => n + 1);
        setInfo("New code sent. Only the newest code works.");
      } else {
        setResends(0);
        onCodeStepChanged?.(true);
      }
    } catch (caught) {
      setError(phoneAuthErrorMessage(caught, { addingToAccount }));
    } finally {
      setBusy(false);
    }
  }

  function request(phone: string, resend: boolean) {
    setBusy(true);
    setError(null);
    setInfo(null);
    if (token.current) {
      void dispatch(phone, resend);
      return;
    }
    if (captchaFailure.current) {
      // The widget already failed; say so now, and ask it to try again. The failure is only
      // forgotten when a token arrives, so a permanent one (no site key, a blocked script)
      // keeps answering at once instead of waiting out the timer.
      turnstile.current?.reset();
      setBusy(false);
      setError(C_CAPTCHA);
      return;
    }
    waiting.current = { phone, resend };
    waitTimer.current = setTimeout(() => {
      if (!waiting.current) return;
      stopWaiting();
      setBusy(false);
      setError(C_CAPTCHA);
    }, CAPTCHA_WAIT_MS);
  }

  function onToken(t: string) {
    token.current = t;
    captchaFailure.current = null;
    const pending = waiting.current;
    if (pending) {
      stopWaiting();
      void dispatch(pending.phone, pending.resend);
    }
  }

  function onCaptchaError(codeName: string) {
    token.current = null;
    if (waiting.current) {
      stopWaiting();
      setBusy(false);
      setError(C_CAPTCHA);
      turnstile.current?.reset();
      return;
    }
    // Expiry is routine (tokens last five minutes): fetch a new one quietly.
    if (codeName === "expired" || codeName === "timeout") turnstile.current?.reset();
    else captchaFailure.current = codeName;
  }

  function send(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    const hostOk = beforeSend?.() ?? true;
    const phone = toE164(local);
    if (!hostOk || phone == null) {
      setShowPhoneError(true);
      setError(null);
      return;
    }
    request(phone, false);
  }

  function resend() {
    if (!sentTo || busy || left > 0) return;
    request(sentTo, true);
  }

  async function verify(event: React.FormEvent) {
    event.preventDefault();
    if (!sentTo || busy) return;
    const problem = codeError(code);
    if (problem) {
      setCodeProblem(problem);
      setError(null);
      return;
    }
    setBusy(true);
    setError(null);
    setInfo(null);
    setCodeProblem(null);
    try {
      await onVerify(sentTo, code.trim());
    } catch (caught) {
      setError(phoneAuthErrorMessage(caught, { verifying: true, addingToAccount }));
    } finally {
      setBusy(false);
    }
  }

  function changeNumber() {
    stopWaiting();
    setSentTo(null);
    setSentAt(null);
    setCode("");
    setCodeProblem(null);
    setError(null);
    setInfo(null);
    onCodeStepChanged?.(false);
  }

  const captcha = <Turnstile ref={turnstile} onToken={onToken} onError={onCaptchaError} />;

  if (sentTo == null) {
    return (
      <form onSubmit={send} className="gap-base flex flex-col" noValidate>
        {fields}
        <BhutanPhoneField
          label="Mobile number"
          value={local}
          onChange={setLocal}
          required
          showError={showPhoneError}
          hint="We'll text a code to this number."
        />
        {captcha}
        {error ? <FormNote kind="error">{error}</FormNote> : null}
        <Button type="submit" busy={busy} fullWidth className="mt-sm shadow-cta-glow">
          {sendLabel}
        </Button>
      </form>
    );
  }

  const label = resendLabel(ladder, resends);
  return (
    <form onSubmit={verify} className="gap-base flex flex-col" noValidate>
      {whatsappFirst(ladder) ? (
        <div>
          <p className="text-body-md text-body">Code sent to your WhatsApp.</p>
          <p className="text-body-sm text-muted mt-xxs">No WhatsApp? It comes by SMS.</p>
        </div>
      ) : (
        <p className="text-body-md text-body">
          Enter the code we texted to{" "}
          <span className="text-ink font-semibold tabular-nums">
            {formatPhoneForDisplay(sentTo)}
          </span>
          .
        </p>
      )}
      <Field
        label="Code"
        value={code}
        onChange={(v) => {
          setCode(v.replace(/[^0-9]/g, "").slice(0, OTP_LENGTH));
          if (codeProblem) setCodeProblem(null);
        }}
        error={codeProblem}
        inputMode="numeric"
        autoComplete="one-time-code"
        placeholder="12345678"
        maxLength={OTP_LENGTH}
        autoFocus
      />
      <p className="text-caption-sm text-muted gap-xs flex items-start">
        <Icons.locked
          className="mt-0.5 shrink-0"
          style={{ width: IconSize.xs, height: IconSize.xs }}
          aria-hidden
        />
        {C_NEVER_ASKS}
      </p>
      {captcha}
      {error ? <FormNote kind="error">{error}</FormNote> : null}
      {info ? <FormNote kind="success">{info}</FormNote> : null}
      <Button type="submit" busy={busy} fullWidth className="shadow-cta-glow">
        {verifyLabel}
      </Button>
      <div className="gap-sm flex flex-wrap items-center justify-between">
        <Button variant="quiet" onClick={changeNumber} disabled={busy}>
          Change number
        </Button>
        <Button variant="quiet" onClick={resend} disabled={busy || left > 0}>
          {left > 0 ? `${label} in ${formatCountdown(left)}` : label}
        </Button>
      </div>
    </form>
  );
}

/** The inline error / success line, as the auth form has always drawn it. */
export function FormNote({
  kind,
  children,
}: {
  kind: "error" | "success";
  children: React.ReactNode;
}) {
  const Icon = kind === "error" ? Icons.error : Icons.info;
  return (
    <p
      role={kind === "error" ? "alert" : "status"}
      className={cn(
        "text-body-sm p-md gap-sm flex items-start rounded-sm",
        kind === "error" ? "bg-error-soft text-error-text" : "bg-success-soft text-success-text",
      )}
    >
      <Icon
        className="mt-0.5 shrink-0"
        style={{ width: IconSize.xs, height: IconSize.xs }}
        aria-hidden
      />
      {children}
    </p>
  );
}
