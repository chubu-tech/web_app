"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { BhutanPhoneField } from "@/components/ui/bhutan-phone-field";
import { Icons, IconSize } from "@/components/ui/icons";
import { ownerErrorMessage } from "@/lib/api/owner-errors";
import { unlinkStaffMember } from "@/lib/api/owner-setup";
import {
  createStaffPhoneInvite,
  revokeStaffInvite,
  type PendingInvite,
} from "@/lib/api/staff-invites";
import { toE164 } from "@/lib/bhutan-phone";
import { formatPhoneForDisplay } from "@/lib/phone-auth";
import { createClient } from "@/lib/supabase/client";

/**
 * Invite someone to a chair, or detach the account already in it — a port of the Login
 * account block in `staff_edit_screen.dart:167-213,426-448`.
 *
 * **New invites go by phone only** (1.9.0, spec 2026-12-23 §5.5): `create_staff_phone_invite`
 * with a Bhutan mobile. A pending **email** invite from before still shows ("Invite sent to
 * name@…") and can still be revoked or accepted; a pending phone invite shows the number as
 * `+975 17 12 34 56`.
 *
 * ## It used to link instantly, and that was the bug
 *
 * This called `link_staff_member`, which resolved an email against `auth.users` and set
 * `profiles.role = 'staff'` on the spot. An owner who knew an address could convert a
 * stranger's account — replacing their entire shell — with no consent and no notice.
 * Upstream removed that RPC in `ee413c6` ("ask before making someone staff") and this was
 * the last caller anywhere. Now the owner invites and the person accepts; nothing about
 * their account moves until they do.
 *
 * ## The message after sending must not depend on whether the account exists
 *
 * `create_staff_invite` deliberately returns one constant answer, with a comment in the
 * SQL warning against a friendlier "we couldn't find that account" branch — because that
 * branch is an account-existence oracle for any address an owner cares to type. The toast
 * below therefore says the same sentence every time, and the pending card states the
 * address rather than a person. Do not "improve" either into a confirmation that somebody
 * is there.
 *
 * ## Three states, not two
 *
 * **Linked** — someone accepted; offer Unlink. **Invited** — outstanding, with the
 * address, when it lapses, and Revoke. **Neither** — the form. Sending while an invite is
 * outstanding is safe: the RPC revokes the old one itself, so re-sending is how you
 * correct a typo.
 *
 * All three are plain rows with no surface of their own: this renders **inside** the editor's
 * "Login account" `SectionCard`, and a bordered box in a bordered card draws the same edge
 * twice. The app's `_loginAccount()` is a bare `Row` for the same reason.
 */
export function StaffLinkCard({
  staffId,
  linkedProfileId,
  pendingInvite,
}: {
  staffId: string;
  linkedProfileId: string | null;
  /** Read server-side by the staff editor page. Null when nothing is outstanding. */
  pendingInvite: PendingInvite | null;
}) {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [showPhoneError, setShowPhoneError] = useState(false);
  const [busy, setBusy] = useState(false);

  async function invite() {
    const e164 = toE164(phone);
    if (e164 == null) {
      setShowPhoneError(true);
      return;
    }
    setBusy(true);
    try {
      await createStaffPhoneInvite(createClient(), staffId, e164);
      setPhone("");
      setShowPhoneError(false);
      // One sentence, whether or not that number belongs to anyone. See above. The app's
      // words (`staff_edit_screen.dart`).
      toast.success(
        `Invite sent to ${formatPhoneForDisplay(e164)}. They join once they sign in with that number and accept.`,
      );
      router.refresh();
    } catch (caught) {
      toast.error(ownerErrorMessage("inviteStaff", caught));
    } finally {
      setBusy(false);
    }
  }

  async function revoke(inviteId: string) {
    setBusy(true);
    try {
      await revokeStaffInvite(createClient(), inviteId);
      toast.success("Invite withdrawn.");
      router.refresh();
    } catch (caught) {
      toast.error(ownerErrorMessage("inviteStaff", caught));
    } finally {
      setBusy(false);
    }
  }

  async function unlink() {
    setBusy(true);
    try {
      await unlinkStaffMember(createClient(), staffId);
      toast.success("Account unlinked.");
      router.refresh();
    } catch (caught) {
      toast.error(ownerErrorMessage("unlinkStaff", caught));
    } finally {
      setBusy(false);
    }
  }

  if (linkedProfileId) {
    return (
      <div className="gap-sm flex items-center">
        <Icons.verified
          className="text-success-text shrink-0"
          style={{ width: IconSize.xs, height: IconSize.xs }}
          aria-hidden
        />
        <p className="text-body-sm text-ink flex-1">Account linked — this staff can sign in.</p>
        <Button variant="quiet" busy={busy} onClick={() => void unlink()}>
          Unlink
        </Button>
      </div>
    );
  }

  if (pendingInvite) {
    // A phone invite (sent from the app) has no email: show the number it went to.
    const InviteIcon = pendingInvite.channel === "phone" ? Icons.phone : Icons.mail;
    return (
      <div>
        <div className="gap-sm flex items-start">
          <InviteIcon
            className="text-muted mt-0.5 shrink-0"
            style={{ width: IconSize.xs, height: IconSize.xs }}
            aria-hidden
          />
          <div className="min-w-0 flex-1">
            {/* The address, not a name. We do not know — and must not imply — that
                anybody holds it. */}
            <p className="text-body-sm text-ink">
              Invite sent to <span className="font-medium">{pendingInvite.label}</span> —
              they join once they accept.
            </p>
            <p className="text-caption text-muted mt-xxs">
              Expires{" "}
              {pendingInvite.expiresAt.toLocaleDateString("en-GB", {
                day: "numeric",
                month: "long",
                timeZone: "Asia/Thimphu",
              })}
              . Sending a new invite replaces this one.
            </p>
          </div>
          <Button variant="quiet" busy={busy} onClick={() => void revoke(pendingInvite.id)}>
            Revoke
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <p className="text-body-sm text-muted mb-sm">
        Invite someone to this chair. They&apos;ll be asked to accept, and once they do
        they can sign in and see only their own bookings and schedule.
      </p>
      <BhutanPhoneField
        label="Their mobile number"
        value={phone}
        onChange={setPhone}
        required
        showError={showPhoneError}
        hint="They sign in with this number to accept."
      />
      <div className="mt-sm">
        <Button
          variant="outlined"
          busy={busy}
          disabled={!phone.trim()}
          onClick={() => void invite()}
        >
          <Icons.send style={{ width: IconSize.xs, height: IconSize.xs }} aria-hidden />
          Send invite
        </Button>
      </div>
    </div>
  );
}
