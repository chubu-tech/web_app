"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Icons, IconSize } from "@/components/ui/icons";
import { FormNote, PhoneOtpForm } from "@/components/auth/phone-otp-form";
import { friendlyAuthError, homeForRole, type Role } from "@/lib/auth";
import { DEFAULT_NEXT, safeNext } from "@/lib/next-path";
import { createClient } from "@/lib/supabase/client";
import { Field, FieldIcon } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import { emailError, nameError, signInPasswordError } from "@/lib/credentials";
import {
  browserInstallId,
  passwordResetErrorMessage,
  sendPasswordReset,
  sendPhoneCode,
  signInWithEmail,
  verifyPhoneCode,
} from "@/lib/phone-auth";

/**
 * Sign in and create an account — **phone first** (Tho 1.9.0, spec 2026-12-23 §5), ported
 * from `tho/app/lib/auth/email_sign_in_screen.dart`.
 *
 * - **Create account is phone-only.** Name, the Customer/Business choice, a Bhutan mobile,
 *   Turnstile, then the 8-digit code. There is no email sign-up anywhere any more, and the
 *   server refuses one too (the Before User Created hook).
 * - **Sign in** opens on the phone form. Existing email accounts get in behind
 *   "Use email instead": email + password, **sign in only**, with "Forgot password?" sending a
 *   reset link to `/reset-password` (D20). After an email sign-in they are asked to add a phone
 *   (`components/auth/add-phone.tsx`).
 *
 * A **route**, not a sheet, unlike the guest wall: this is where a returning customer arrives
 * deliberately, so it has to be bookmarkable, survive a refresh and work with a password
 * manager.
 *
 * **The Customer/Business toggle stays on the phone form.** Choosing "Business" promises a
 * console, never a listing, and nothing here grants anything: `handle_new_user` whitelists
 * `customer | staff | owner` from the metadata, the role is a routing hint, and a salon
 * created afterwards still opens `pending` review. The metadata is the app's exactly
 * (`Api.sendPhoneCode`), so both clients provision the same profile.
 *
 * **The dev quick-login chips** (`email_sign_in_screen.dart:396`) are deliberately not
 * ported: a bundled seed password has no safe equivalent on a public website.
 */
export function AuthForm({
  mode,
  next,
  initialMethod = "phone",
}: {
  mode: "sign-in" | "sign-up";
  next: string;
  /** Which form shows first. The pages always open on the phone form. */
  initialMethod?: "phone" | "email";
}) {
  const router = useRouter();
  const [method, setMethod] = useState<"phone" | "email">(initialMethod);
  const [fullName, setFullName] = useState("");
  const [nameProblem, setNameProblem] = useState<string | null>(null);
  const [role, setRole] = useState<SignUpRole>("customer");
  const [onCodeStep, setOnCodeStep] = useState(false);

  const signUp = mode === "sign-up";
  const target = safeNext(next);

  return (
    <div className="gap-base flex flex-col">
      {/*
        The intro follows the form under it. "Use email instead" is sign-in only, so on
        /sign-up the "Create an account…" line would sit above a form that can't create one
        (QA 2026-12-23). The app says only "to book appointments" on sign-up, because on a
        phone the role cards are the next thing your eye lands on; on the web this line is
        what a marketing-site visitor reads before deciding the page is not for them, so it
        names both.
      */}
      <p className="text-body-md text-muted mb-sm text-center">
        {method === "email"
          ? "Sign in with the email and password on your account."
          : signUp
            ? "Create an account to book appointments, or to run your salon."
            : "Sign in to book and manage appointments."}
      </p>
      {method === "phone" ? (
        <>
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
            <button
              type="button"
              onClick={() => setMethod("email")}
              className="text-body-sm text-muted hover:text-ink self-center underline"
            >
              Use email instead
            </button>
          )}
        </>
      ) : (
        <>
          <EmailSignInForm onSignedIn={() => landAfterAuth(router, target)} />
          <button
            type="button"
            onClick={() => setMethod("phone")}
            className="text-body-sm text-muted hover:text-ink self-center underline"
          >
            Use your mobile number instead
          </button>
        </>
      )}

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
        className="border-hairline text-title text-ink hover:bg-surface-soft inline-flex min-h-12 items-center justify-center rounded-sm border font-medium"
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
 * Email + password, **sign in only** — for accounts made before sign-up went phone-only.
 *
 * The password rule is "filled in", never the new-password rule: somebody who set a
 * 6-character password years ago still has to be able to get in.
 *
 * "Forgot password?" needs only the email: an empty one is a field error and no call.
 */
export function EmailSignInForm({ onSignedIn }: { onSignedIn: () => Promise<void> | void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [reveal, setReveal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string | null;
    password?: string | null;
  }>({});

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const problems = { email: emailError(email), password: signInPasswordError(password) };
    setFieldErrors(problems);
    setError(null);
    setInfo(null);
    if (problems.email || problems.password) return;

    setBusy(true);
    try {
      await signInWithEmail(createClient(), email, password);
      await onSignedIn();
    } catch (caught) {
      setBusy(false);
      setError(friendlyAuthError(caught));
    }
  }

  async function forgot() {
    const problem = emailError(email);
    setFieldErrors({ email: problem });
    setError(null);
    setInfo(null);
    if (problem) return;
    setBusy(true);
    try {
      await sendPasswordReset(createClient(), email);
      setInfo("Check your email for a reset link");
    } catch (caught) {
      setError(passwordResetErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="gap-base flex flex-col" noValidate>
      <Field
        label="Email"
        type="email"
        value={email}
        onChange={(v) => {
          setEmail(v);
          if (fieldErrors.email) setFieldErrors((e) => ({ ...e, email: null }));
        }}
        error={fieldErrors.email}
        autoComplete="email"
        placeholder="you@example.com"
        prefix={<FieldIcon icon={Icons.mail} />}
      />

      <Field
        label="Password"
        type={reveal ? "text" : "password"}
        value={password}
        onChange={(v) => {
          setPassword(v);
          if (fieldErrors.password) setFieldErrors((e) => ({ ...e, password: null }));
        }}
        error={fieldErrors.password}
        autoComplete="current-password"
        prefix={<FieldIcon icon={Icons.locked} />}
        suffix={
          <button
            type="button"
            onClick={() => setReveal((r) => !r)}
            aria-label={reveal ? "Hide password" : "Show password"}
            className="text-muted hover:text-ink flex size-12 items-center justify-center rounded-full"
          >
            {reveal ? (
              <Icons.hidden style={{ width: IconSize.sm, height: IconSize.sm }} aria-hidden />
            ) : (
              <Icons.visible style={{ width: IconSize.sm, height: IconSize.sm }} aria-hidden />
            )}
          </button>
        }
      />

      <button
        type="button"
        onClick={() => void forgot()}
        disabled={busy}
        className="text-body-sm text-rausch-cta self-end font-medium underline"
      >
        Forgot password?
      </button>

      {error ? <FormNote kind="error">{error}</FormNote> : null}
      {info ? <FormNote kind="success">{info}</FormNote> : null}

      <Button type="submit" busy={busy} fullWidth className="mt-sm shadow-cta-glow">
        Sign in
      </Button>
    </form>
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
 * (`email_sign_in_screen.dart:384`), card for card: rausch outline and a pale tint on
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
                "py-base px-sm flex flex-1 cursor-pointer flex-col items-center rounded-md border text-center",
                "transition-colors duration-[var(--duration-fast)]",
                "has-focus-visible:outline-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2",
                selected
                  ? "border-rausch bg-rausch-soft border-2"
                  : "border-hairline hover:border-border-strong",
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
