"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Icons, IconSize } from "@/components/ui/icons";
import { Sheet } from "@/components/ui/sheet";
import { PhoneOtpForm } from "@/components/auth/phone-otp-form";
import {
  browserInstallId,
  confirmPhoneVerification,
  startPhoneVerification,
} from "@/lib/phone-auth";
import { markPhonePrompted } from "@/lib/phone-prompt";
import { createClient } from "@/lib/supabase/client";

/**
 * Adding a verified mobile to the signed-in account (spec 2026-12-23 §5.3) — three surfaces,
 * one flow. The number goes onto the **same** auth user (`updateUser({ phone })`, a
 * `phone_change` code, a session refresh), so the salon, bookings and history all stay. A
 * number on another account gets "That number is on another Tho account…" and nothing moves.
 *
 * - {@link AddPhonePrompt}: the customer sheet, for an older account with no number. Dismissible.
 * - {@link PhoneBanner}: owners and staff, on their shell until verified. Never dismissible,
 *   never in the way.
 * - {@link VerifyMobileRow}: the "Mobile number · Verify" settings row.
 */

const ADDED = "Mobile number added. You can sign in with it next time.";

/** The phone form wired to "add to this account". Calls `onDone` once the number is on it. */
export function AddPhoneForm({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  return (
    <PhoneOtpForm
      addingToAccount
      verifyLabel="Add number"
      onSend={(phone, captchaToken) =>
        startPhoneVerification(createClient(), {
          phone,
          captchaToken,
          installId: browserInstallId(),
        })
      }
      onVerify={async (phone, code) => {
        // The number is verified once this resolves. A refresh that lagged ("sessionStale")
        // only delays the token, and `router.refresh()` re-reads the user anyway.
        await confirmPhoneVerification(createClient(), phone, code);
        toast.success(ADDED);
        router.refresh();
        onDone();
      }}
    />
  );
}

/**
 * The customer sheet: "Add your mobile number" / "You'll sign in with it next time." with
 * "Add number" and "Not now". Rendered by the customer shell only when `shouldAskForPhone`
 * says so. Any way out that isn't adding a number — "Not now", the close button, Escape —
 * records the dismissal, so the next ask is 7 days away.
 */
export function AddPhonePrompt() {
  const [open, setOpen] = useState(true);
  const [adding, setAdding] = useState(false);

  function notNow() {
    setOpen(false);
    void markPhonePrompted(createClient());
  }

  return (
    <Sheet open={open} onClose={notNow} title="Add your mobile number">
      <div className="p-base gap-base flex flex-col">
        {adding ? (
          <AddPhoneForm onDone={() => setOpen(false)} />
        ) : (
          <>
            <div className="flex flex-col items-center text-center">
              <span className="bg-surface-soft flex size-16 items-center justify-center rounded-full">
                <Icons.phone
                  className="text-rausch-cta"
                  style={{ width: IconSize.lg, height: IconSize.lg }}
                  aria-hidden
                />
              </span>
              <p className="text-body-md text-body mt-md">You&apos;ll sign in with it next time.</p>
            </div>
            <Button fullWidth onClick={() => setAdding(true)}>
              Add number
            </Button>
          </>
        )}
        <Button variant="quiet" fullWidth onClick={notNow}>
          Not now
        </Button>
      </div>
    </Sheet>
  );
}

/** The sheet the banner and the settings row open. Closing it simply closes it. */
function AddPhoneSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Add your mobile number">
      <div className="p-base">{open ? <AddPhoneForm onDone={onClose} /> : null}</div>
    </Sheet>
  );
}

/**
 * Owners and staff without a verified mobile: a strip above the page, on every route of their
 * shell, until they add one. Not dismissible and not a wall — the console works under it.
 */
export function PhoneBanner() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div
        role="status"
        className="bg-rausch-soft border-hairline-soft px-base tablet:px-lg py-sm gap-md flex items-center border-b"
      >
        <Icons.phone
          className="text-rausch-cta shrink-0"
          style={{ width: IconSize.sm, height: IconSize.sm }}
          aria-hidden
        />
        <p className="text-body-sm text-ink flex-1">
          Add your mobile number to keep your salon account secure.
        </p>
        <Button variant="outlined" onClick={() => setOpen(true)}>
          Add
        </Button>
      </div>
      <AddPhoneSheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}

/**
 * "Mobile number" in settings: the verified number, or "Verify". `phone` is the display form
 * of a **verified** number (`verifiedPhoneOf`), never `profiles.phone`.
 */
export function VerifyMobileRow({ phone }: { phone: string | null }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="p-base gap-md flex min-h-14 items-center">
      <Icons.phone
        className="text-muted shrink-0"
        style={{ width: IconSize.sm, height: IconSize.sm }}
        aria-hidden
      />
      <span className="text-body-md text-body flex-1">Mobile number</span>
      {phone ? (
        <span className="text-body-sm text-muted gap-xs flex items-center tabular-nums">
          {phone}
          <Icons.verified
            className="text-success-text"
            style={{ width: IconSize.xs, height: IconSize.xs }}
            aria-label="Verified"
          />
        </span>
      ) : (
        <Button variant="outlined" onClick={() => setOpen(true)}>
          Verify
        </Button>
      )}
      <AddPhoneSheet open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
