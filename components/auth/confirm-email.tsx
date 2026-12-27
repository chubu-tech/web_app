"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { landAfterAuth } from "@/components/auth/land-after-auth";
import { createClient } from "@/lib/supabase/client";

/** The one button behind the link in a verification email. */
export function ConfirmEmail({
  tokenHash,
  type,
  next,
}: {
  tokenHash: string | null;
  type: "signup" | "email_change" | null;
  next: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(!tokenHash || !type);

  async function confirm() {
    if (!tokenHash || !type) return;
    setBusy(true);
    try {
      const { error } = await createClient().auth.verifyOtp({ token_hash: tokenHash, type });
      if (error) throw error;
      await landAfterAuth(router, next);
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }

  if (failed) {
    return (
      <div className="gap-base flex flex-col text-center">
        <p role="alert" className="text-title text-ink font-medium">
          This link has expired or was already used
        </p>
        <p className="text-body-md text-muted">
          Try signing in. If your email still needs confirming, we&apos;ll send you a new code.
        </p>
        <Link href="/sign-in" className="text-rausch-cta font-medium underline">
          Go to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="gap-base flex flex-col text-center">
      <p className="text-title text-ink font-medium">Confirm your email</p>
      <p className="text-body-md text-muted">One tap finishes your Tho account.</p>
      <Button busy={busy} fullWidth onClick={() => void confirm()}>
        Confirm my email
      </Button>
    </div>
  );
}
