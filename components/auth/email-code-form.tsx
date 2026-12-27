"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FormNote } from "@/components/auth/form-note";
import {
  EMAIL_CODE_MAX,
  EMAIL_RESEND_SECONDS,
  emailCodeError,
  emailVerificationMessage,
} from "@/lib/email-verification";

/**
 * "We emailed you a code." Shared by sign-up, sign-in to an unverified account, and the guest
 * wall, which differ only in what checking and re-sending mean. Both callbacks report failure
 * by throwing; the throw becomes a sentence and the step does not change.
 */
export function EmailCodeForm({
  email,
  onVerify,
  onResend,
  onChangeEmail,
}: {
  email: string;
  onVerify: (code: string) => Promise<void>;
  onResend: () => Promise<void>;
  onChangeEmail: () => void;
}) {
  const [code, setCode] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // An email went out just before this appeared, so it opens mid-cooldown.
  const [left, setLeft] = useState(EMAIL_RESEND_SECONDS);

  useEffect(() => {
    if (left <= 0) return;
    const id = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);

  async function verify(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    const found = emailCodeError(code);
    setProblem(found);
    setError(null);
    setInfo(null);
    if (found) return;
    setBusy(true);
    try {
      await onVerify(code.trim());
    } catch (caught) {
      setError(emailVerificationMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    if (busy || left > 0) return;
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      await onResend();
      setCode("");
      setProblem(null);
      setLeft(EMAIL_RESEND_SECONDS);
      setInfo("New code sent. Only the newest code works.");
    } catch (caught) {
      setError(emailVerificationMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={verify} className="gap-base flex flex-col" noValidate>
      <p className="text-body-md text-body">
        Enter the code we emailed to{" "}
        <span className="text-ink font-semibold break-all">{email}</span>. It can take a minute, so
        check your spam folder too.
      </p>
      <Field
        label="Code"
        value={code}
        onChange={(v) => {
          setCode(v.replace(/[^0-9]/g, "").slice(0, EMAIL_CODE_MAX));
          if (problem) setProblem(null);
        }}
        error={problem}
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus
      />
      {error ? <FormNote kind="error">{error}</FormNote> : null}
      {info ? <FormNote kind="success">{info}</FormNote> : null}
      <Button type="submit" busy={busy} fullWidth>
        Verify email
      </Button>
      <div className="gap-sm flex flex-wrap items-center justify-between">
        <Button variant="quiet" type="button" onClick={onChangeEmail} disabled={busy}>
          Change email
        </Button>
        <Button
          variant="quiet"
          type="button"
          onClick={() => void resend()}
          disabled={busy || left > 0}
        >
          {left > 0 ? `Send a new code in ${left}s` : "Send a new code"}
        </Button>
      </div>
    </form>
  );
}
