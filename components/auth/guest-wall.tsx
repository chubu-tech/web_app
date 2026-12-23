"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Icons, IconSize } from "@/components/ui/icons";
import { Sheet } from "@/components/ui/sheet";
import { PhoneOtpForm } from "@/components/auth/phone-otp-form";
import { GUEST_ACTIONS, resumeUpgrade, type GuestAction } from "@/lib/auth";
import { nameError } from "@/lib/credentials";
import {
  browserInstallId,
  confirmPhoneVerification,
  startPhoneVerification,
} from "@/lib/phone-auth";
import { createClient } from "@/lib/supabase/client";

/**
 * The wall a guest meets when they try to do something that commits them (THO-24),
 * ported from `tho/app/lib/auth/guest_wall.dart`.
 *
 * **A sheet at the point of action, never a redirect.** The guest has already chosen
 * a salon, a service and a time; throwing that away to go and make an account is how
 * you lose them.
 *
 * **Phone only** (1.9.0, spec 2026-12-23 §5.1). The guest's own anonymous user gets the number
 * attached — `updateUser({ phone })`, an 8-digit `phone_change` code, then a session refresh
 * (`lib/phone-auth.ts`) — so the **same user id** carries on and everything they saved as a
 * guest survives. The email upgrade is gone; so is "check your inbox", which a verified number
 * never needs. A number that is already on another account fails before any code is sent, with
 * the "another Tho account" sentence, and nothing is created.
 *
 * One addition the app has no equivalent of: an **"already have an account"** link into
 * `/sign-in?next=…`. On the web the most likely visitor here is a returning customer who
 * simply isn't signed in.
 *
 * `onUpgraded` fires only when the caller should retry what it was doing — i.e. the
 * session now proves a real account.
 */
export function GuestWall({
  open,
  onClose,
  action,
  onUpgraded,
  /** Where `/sign-in` should return to. Defaults to the current URL. */
  next,
}: {
  open: boolean;
  onClose: () => void;
  action: GuestAction;
  onUpgraded: () => void;
  next?: string;
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [nameProblem, setNameProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /*
    True once the number is verified but this browser's token still says guest. The form comes
    off the sheet then — a second `updateUser` would ask for another code for a number that is
    already on the account — and "Continue" re-checks instead.
  */
  const [stale, setStale] = useState(false);

  const signInHref = `/sign-in?next=${encodeURIComponent(
    next ?? (typeof window === "undefined" ? "/" : window.location.pathname + window.location.search),
  )}`;

  async function check() {
    setBusy(true);
    const outcome = await resumeUpgrade(createClient());
    setBusy(false);
    settle(outcome === "ready");
  }

  function settle(ready: boolean) {
    if (!ready) {
      setStale(true);
      return;
    }
    setStale(false);
    // Role lives in a server component, so the shell has to re-render before the
    // caller retries against the new session.
    router.refresh();
    onClose();
    onUpgraded();
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={stale ? "One more step" : `Create an account to ${GUEST_ACTIONS[action]}`}
    >
      <div className="p-base gap-base flex flex-col">
        <div className="flex flex-col items-center text-center">
          <span className="bg-surface-soft flex size-16 items-center justify-center rounded-full">
            <Icons.person
              className="text-rausch-cta"
              style={{ width: IconSize.lg, height: IconSize.lg }}
              aria-hidden
            />
          </span>
          <p className="text-body-sm text-muted mt-md">
            {stale
              ? "Your account is made — we just need this browser signed in to it."
              : "It takes a moment, and you keep everything you've saved so far."}
          </p>
        </div>

        {stale ? (
          <>
            {/*
              Not phrased as a failure to create the account, because the account exists. What
              failed is this browser proving it — and the fix is one more tap.
            */}
            <p role="alert" className="text-body-sm text-error-text">
              Your account is ready, but this browser couldn&apos;t finish signing you in. Tap
              Continue to try again.
            </p>
            <Button type="button" busy={busy} fullWidth onClick={() => void check()}>
              Continue
            </Button>
          </>
        ) : (
          <PhoneOtpForm
            sendLabel="Send code"
            verifyLabel="Create account"
            addingToAccount
            beforeSend={() => {
              const problem = nameError(fullName);
              setNameProblem(problem);
              return problem == null;
            }}
            fields={
              /*
                Required: the salon sees this name on the booking. `handle_new_user` is AFTER
                INSERT and an anonymous user's INSERT carries no metadata, so this (and
                `handle_user_meta_update`) is how the name reaches `profiles` at all.
              */
              <Field
                label="Your name"
                hint="The salon sees this on your booking"
                value={fullName}
                onChange={(v) => {
                  setFullName(v);
                  if (nameProblem) setNameProblem(null);
                }}
                error={nameProblem}
                autoComplete="name"
              />
            }
            onSend={(phone, captchaToken) =>
              startPhoneVerification(createClient(), {
                phone,
                captchaToken,
                installId: browserInstallId(),
                fullName,
              })
            }
            onVerify={async (phone, code) => {
              const outcome = await confirmPhoneVerification(createClient(), phone, code, fullName);
              settle(outcome === "ready");
            }}
          />
        )}

        <p className="text-body-sm text-muted text-center">
          Already have an account?{" "}
          <Link href={signInHref} className="text-rausch-cta font-medium underline">
            Sign in
          </Link>
        </p>

        <Button variant="quiet" fullWidth onClick={onClose} disabled={busy}>
          {stale ? "Not now" : "Keep looking around"}
        </Button>
      </div>
    </Sheet>
  );
}
