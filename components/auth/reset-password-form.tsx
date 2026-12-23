"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldIcon } from "@/components/ui/field";
import { Icons } from "@/components/ui/icons";
import { FormNote } from "@/components/auth/phone-otp-form";
import { friendlyAuthError } from "@/lib/auth";
import {
  LINK_EXPIRED,
  PASSWORD_CHANGED,
  establishRecoverySession,
  readRecoveryLink,
  resetPasswordProblems,
  setNewPassword,
} from "@/lib/password-reset";
import { createClient } from "@/lib/supabase/client";

type Phase = "checking" | "form" | "expired" | "done";
type Problems = { password: string | null; confirm: string | null };

/**
 * Setting a new password from the reset email (D20). The link handling and the rules are in
 * `lib/password-reset.ts`; this is the state around them.
 */
export function ResetPasswordForm() {
  const [phase, setPhase] = useState<Phase>("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [problems, setProblems] = useState<Problems>({ password: null, confirm: null });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    const link = readRecoveryLink({ search: window.location.search, hash: window.location.hash });
    void establishRecoverySession(createClient(), link).then((ok) => {
      if (!live) return;
      // The link is spent either way; a reload must not try it again (or leave tokens in the
      // address bar for a screenshot).
      window.history.replaceState(null, "", window.location.pathname);
      setPhase(ok ? "form" : "expired");
    });
    return () => {
      live = false;
    };
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const found = resetPasswordProblems(password, confirm);
    setProblems(found);
    setError(null);
    if (found.password || found.confirm) return;
    setBusy(true);
    try {
      await setNewPassword(createClient(), password);
      setPhase("done");
    } catch (caught) {
      setError(friendlyAuthError(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <ResetPasswordView
      phase={phase}
      password={password}
      confirm={confirm}
      problems={problems}
      error={error}
      busy={busy}
      onPassword={(v) => {
        setPassword(v);
        if (problems.password) setProblems((p) => ({ ...p, password: null }));
      }}
      onConfirm={(v) => {
        setConfirm(v);
        if (problems.confirm) setProblems((p) => ({ ...p, confirm: null }));
      }}
      onSubmit={submit}
    />
  );
}

/** Each phase drawn from props alone, so every one of them can be rendered in a test. */
export function ResetPasswordView({
  phase,
  password,
  confirm,
  problems,
  error,
  busy,
  onPassword,
  onConfirm,
  onSubmit,
}: {
  phase: Phase;
  password: string;
  confirm: string;
  problems: Problems;
  error: string | null;
  busy: boolean;
  onPassword: (v: string) => void;
  onConfirm: (v: string) => void;
  onSubmit: (event: React.FormEvent) => void;
}) {
  if (phase === "checking") {
    return (
      <p role="status" className="text-body-md text-muted text-center">
        Checking your link…
      </p>
    );
  }

  if (phase === "expired") {
    return (
      <div className="gap-base flex flex-col text-center">
        <p role="alert" className="text-title text-ink font-medium">
          {LINK_EXPIRED}
        </p>
        <p className="text-body-md text-muted">
          Reset links work once and only for a short while. Ask for a new one with
          &quot;Forgot password?&quot; on the sign-in screen.
        </p>
        <Link href="/sign-in" className="text-rausch-cta font-medium underline">
          Go to sign in
        </Link>
      </div>
    );
  }

  if (phase === "done") {
    return (
      <div className="gap-base flex flex-col text-center">
        <p role="status" className="text-title text-ink font-medium">
          {PASSWORD_CHANGED}
        </p>
        <Link href="/sign-in" className="text-rausch-cta font-medium underline">
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="gap-base flex flex-col" noValidate>
      <p className="text-body-md text-muted text-center">Choose a new password.</p>
      <Field
        label="New password"
        type="password"
        value={password}
        onChange={onPassword}
        error={problems.password}
        hint="At least 8 characters, with a letter and a number"
        autoComplete="new-password"
        prefix={<FieldIcon icon={Icons.locked} />}
      />
      <Field
        label="Confirm new password"
        type="password"
        value={confirm}
        onChange={onConfirm}
        error={problems.confirm}
        autoComplete="new-password"
        prefix={<FieldIcon icon={Icons.locked} />}
      />
      {error ? <FormNote kind="error">{error}</FormNote> : null}
      <Button type="submit" busy={busy} fullWidth className="mt-sm shadow-cta-glow">
        Change password
      </Button>
    </form>
  );
}
