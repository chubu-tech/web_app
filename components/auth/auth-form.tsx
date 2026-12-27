"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import { Icons, IconSize } from "@/components/ui/icons";
import { PhoneOtpForm } from "@/components/auth/phone-otp-form";
import { homeForRole, type Role } from "@/lib/auth";
import { DEFAULT_NEXT, safeNext } from "@/lib/next-path";
import { createClient } from "@/lib/supabase/client";
import { Field, FieldIcon } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import { nameError } from "@/lib/credentials";
import {
  browserInstallId,
  sendPhoneCode,
  verifyPhoneCode,
} from "@/lib/phone-auth";

/**
 * Sign in and create an account, **by phone only** (Chojay, 2026-12-27): a Bhutan mobile,
 * Turnstile, then the 8-digit code. Create account adds a name and the Customer/Business
 * choice. There is no email or password anywhere, matching the app's `sign_in_screen.dart`.
 *
 * A **route**, not a sheet, unlike the guest wall: this is where a returning customer arrives
 * deliberately, so it has to be bookmarkable, and survive a refresh.
 *
 * **The Customer/Business toggle stays on the phone form.** Choosing "Business" promises a
 * console, never a listing, and nothing here grants anything: `handle_new_user` whitelists
 * `customer | staff | owner` from the metadata, the role is a routing hint, and a salon
 * created afterwards still opens `pending` review. The metadata is the app's exactly
 * (`Api.sendPhoneCode`), so both clients provision the same profile.
 */
export function AuthForm({
  mode,
  next,
}: {
  mode: "sign-in" | "sign-up";
  next: string;
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [nameProblem, setNameProblem] = useState<string | null>(null);
  const [role, setRole] = useState<SignUpRole>("customer");
  const [onCodeStep, setOnCodeStep] = useState(false);

  const signUp = mode === "sign-up";
  const target = safeNext(next);

  return (
    <div className="gap-base flex flex-col">
      {/*
        The app says only "to book appointments" on sign-up, because on a phone the role
        cards are the next thing your eye lands on; on the web this line is what a
        marketing-site visitor reads before deciding the page is not for them, so it names both.
      */}
      <p className="text-body-md text-muted mb-sm text-center">
        {signUp
          ? "Create an account to book appointments, or to run your salon."
          : "Sign in to book and manage appointments."}
      </p>
      <PhoneOtpForm
        onCodeStepChanged={setOnCodeStep}
        beforeSend={() => {
          if (!signUp) return true;
          const problem = nameError(fullName);
          setNameProblem(problem);
          return problem == null;
        }}
        fields={
          signUp ? (
            <>
              <Field
                label="Your name"
                value={fullName}
                onChange={(v) => {
                  setFullName(v);
                  if (nameProblem) setNameProblem(null);
                }}
                error={nameProblem}
                autoComplete="name"
                prefix={<FieldIcon icon={Icons.person} />}
              />
              <RolePicker value={role} onChange={setRole} />
            </>
          ) : null
        }
        onSend={(phone, captchaToken) =>
          sendPhoneCode(createClient(), {
            phone,
            captchaToken,
            installId: browserInstallId(),
            createAccount: signUp,
            fullName: signUp ? fullName : undefined,
            role,
          })
        }
        onVerify={async (phone, code) => {
          await verifyPhoneCode(createClient(), phone, code, signUp ? fullName : undefined);
          await landAfterAuth(router, target);
        }}
      />

      {onCodeStep ? null : (
        <p className="text-body-sm text-muted text-center">
          {signUp ? "Already have an account? " : "New here? "}
          <Link
            href={`/${signUp ? "sign-in" : "sign-up"}?next=${encodeURIComponent(target)}`}
            className="text-rausch-cta font-medium underline"
          >
            {signUp ? "Sign in" : "Create one"}
          </Link>
        </p>
      )}

      {/* An account is only needed to commit to something. Anyone can look around
          first — a wall in front of the salon list asks for commitment before
          showing anything worth committing to (THO-24). */}
      <div className="gap-md mt-sm flex items-center">
        <span className="bg-hairline h-px flex-1" />
        <span className="text-caption-sm text-muted">or</span>
        <span className="bg-hairline h-px flex-1" />
      </div>
      <Link
        href="/discover"
        className="border-control text-title text-ink hover:bg-surface-soft inline-flex min-h-12 items-center justify-center rounded-control border font-medium"
      >
        Browse without an account
      </Link>
      <p className="text-caption-sm text-muted text-center">
        Look around freely. You only need an account to book, join a queue or message
        a salon.
      </p>
    </div>
  );
}

/**
 * Where a freshly signed-in user belongs.
 *
 * **An explicit `?next=` wins; the role decides the default.** Someone who signed in
 * halfway through a booking gets their booking back, whatever their role — that is the
 * whole reason `next` exists, and an owner who followed a link to a salon page meant to
 * go there. Only when `next` is the bare default does the role choose, which is what
 * makes a plain sign-in land an owner on `/business` instead of Discover.
 *
 * `router.refresh()` is required either way: role resolution happens in a server
 * component (`lib/session.ts`), so the shell has to re-render against the new cookie
 * before the navigation, or the owner nav renders for the previous session.
 */
async function landAfterAuth(
  router: ReturnType<typeof useRouter>,
  target: string,
) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let destination = target;
  if (user && target === DEFAULT_NEXT) {
    const { data } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    destination = homeForRole((data?.role as Role | undefined) ?? "customer");
  }

  router.refresh();
  router.replace(destination);
}

/**
 * The two roles sign-up can mint. **A subset of `Role`, not a parallel union**, so that
 * `staff` and `admin` cannot leak in here: a stylist is linked to a salon by its owner
 * and an operator is promoted in SQL, neither of which is a thing to choose on a form.
 * `handle_new_user` whitelists the same way on the server.
 */
type SignUpRole = Extract<Role, "customer" | "owner">;

const ROLE_CHOICES: {
  value: SignUpRole;
  label: string;
  hint: string;
  icon: typeof Icons.salon;
}[] = [
  { value: "customer", label: "Customer", hint: "Book appointments", icon: Icons.person },
  { value: "owner", label: "Business", hint: "Run a salon", icon: Icons.salon },
];

/**
 * What someone is signing up as — a port of `_RoleToggle`
 * (`sign_in_screen.dart`), card for card: rausch outline and a pale tint on
 * the chosen one.
 *
 * **Real radios in a `<fieldset>`** where the Dart uses tappable cards. That is the
 * same departure `SelectTile` makes and for the same reason: arrow-key movement inside
 * the group, and a screen reader that reads "I am a — Business, 2 of 2" instead of two
 * unrelated controls. The input is `sr-only` rather than hidden so it still takes
 * focus, and the card paints the ring itself with `has-focus-visible` — a keyboard
 * user has to be able to see which card they are on.
 *
 * The one-line hints have no equivalent in the app, and are here because the audiences
 * differ: somebody who installed a salon app knows which one they are, somebody who
 * arrived from a search result may be reading the word "Business" cold.
 */
function RolePicker({
  value,
  onChange,
}: {
  value: SignUpRole;
  onChange: (role: SignUpRole) => void;
}) {
  return (
    <fieldset>
      <legend className="text-caption text-muted">I am a</legend>
      <div className="gap-md mt-sm flex">
        {ROLE_CHOICES.map(({ value: choice, label, hint, icon: Icon }) => {
          const selected = value === choice;
          return (
            <label
              key={choice}
              className={cn(
                "py-base px-sm flex flex-1 cursor-pointer flex-col items-center rounded-control border text-center",
                "transition-colors duration-[var(--duration-fast)]",
                "has-focus-visible:outline-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2",
                selected
                  ? "border-rausch bg-rausch-soft border-2"
                  : "border-control hover:border-ink",
              )}
            >
              <input
                type="radio"
                name="role"
                value={choice}
                checked={selected}
                onChange={() => onChange(choice)}
                className="sr-only"
              />
              <Icon
                className={selected ? "text-rausch" : "text-muted"}
                style={{ width: IconSize.md, height: IconSize.md }}
                aria-hidden
              />
              <span className="text-title text-ink mt-xs font-medium">{label}</span>
              <span className="text-caption-sm text-muted">{hint}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
