"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Icons, IconSize } from "@/components/ui/icons";
import { BhutanPhoneField } from "@/components/ui/bhutan-phone-field";
import { EmailCodeForm } from "@/components/auth/email-code-form";
import { FormNote } from "@/components/auth/form-note";
import { landAfterAuth } from "@/components/auth/land-after-auth";
import { friendlyAuthError, type Role } from "@/lib/auth";
import {
  EMAIL_SEND_FAILED,
  EMAIL_TAKEN,
  isEmailNotConfirmed,
  isEmailSentRecently,
  isTakenSignUp,
  resendSignUpEmail,
  verifySignUpEmail,
} from "@/lib/email-verification";
import { bhutanPhoneError, toE164 } from "@/lib/bhutan-phone";
import { CONTACT_PHONE_KEY } from "@/lib/contact-phone";
import { safeNext } from "@/lib/next-path";
import { sendPasswordReset } from "@/lib/password-reset";
import { createClient } from "@/lib/supabase/client";
import { Field, FieldIcon } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import {
  emailError,
  nameError,
  newPasswordError,
  signInPasswordError,
} from "@/lib/credentials";

/**
 * Email and password sign-in / sign-up, ported from
 * `tho/app/lib/auth/email_sign_in_screen.dart`.
 *
 * A **route**, not a sheet, unlike the guest wall: this is where a returning
 * customer arrives deliberately, so it has to be bookmarkable, survive a refresh,
 * work with a password manager, and give the confirmation email somewhere to land.
 * The guest wall stays a sheet because its job is the opposite — never lose the
 * half-finished booking behind it.
 *
 * **The dev quick-login chips** (`email_sign_in_screen.dart:396`) are the one thing
 * deliberately not ported: they are `kDebugMode`-gated in Flutter, and a bundled seed
 * password has no safe equivalent on a public website.
 *
 * **The Customer/Business toggle is ported** (`_RoleToggle`,
 * `email_sign_in_screen.dart:384`). It was left out while the only way to be an owner
 * here was for an operator to create the account *and* the salon together — a
 * self-served owner would have landed on a console with no salon in it. 3b built
 * `/business/new` and `NoSalonYet`, so that is no longer true: an owner who signs up
 * here is walked straight into adding their shop.
 *
 * Choosing "Business" promises a console, never a listing, and nothing here grants
 * anything. `handle_new_user` whitelists `customer | staff | owner` from the metadata
 * before writing the profile and says in its own comment that role is a routing hint;
 * authority is `businesses.owner_id` and RLS, and a salon created this way still opens
 * `pending` review.
 */
export function AuthForm({
  mode,
  next,
}: {
  mode: "sign-in" | "sign-up";
  next: string;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [showPhoneError, setShowPhoneError] = useState(false);
  const [role, setRole] = useState<SignUpRole>("customer");
  const [reveal, setReveal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  /*
    **Per field, and all judged in one pass.** A form with three problems reports three, and
    each message names the field it belongs to rather than putting one line at the foot of the
    page about a field the person has already scrolled past.
  */
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string | null;
    email?: string | null;
    password?: string | null;
  }>({});

  /*
    Set once Supabase has emailed a code to this address; the form gives way to the code step.
    `newPassword` is true after a sign-up — see `verifySignUpEmail` for why that matters.
  */
  const [awaitingCode, setAwaitingCode] = useState<{ email: string; newPassword: boolean } | null>(
    null,
  );

  const signUp = mode === "sign-up";
  const target = safeNext(next);

  async function submit(event: React.FormEvent) {
    event.preventDefault();

    /*
      Judged here rather than left to the server, because the server answers about the
      *request*: `a@` comes back as "Unable to validate email address: invalid format", which
      says nothing about what to type instead. `lib/credentials.ts` is the one place these
      rules live, and it is shared with the guest wall.

      **The password rule differs by mode, and that is not an oversight.** Sign-up applies the
      8-character rule; sign-in checks only that the box is filled. Somebody who set a
      6-character password before that rule existed still has to be able to get in, and
      telling them their correct password is too short would be a lie about why they cannot.
    */
    const problems = {
      name: signUp ? nameError(fullName) : null,
      email: emailError(email),
      password: signUp ? newPasswordError(password) : signInPasswordError(password),
    };
    const phoneProblem = signUp ? bhutanPhoneError(phone, { required: true }) : null;
    setFieldErrors(problems);
    setShowPhoneError(phoneProblem != null);
    if (phoneProblem || problems.name || problems.email || problems.password) {
      setError(null);
      setInfo(null);
      return;
    }

    setBusy(true);
    setError(null);
    setInfo(null);

    const supabase = createClient();
    try {
      if (signUp) {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            // `handle_new_user` reads these to provision the profile row, which is
            // why the role travels as auth metadata rather than being written after.
            data: {
              full_name: fullName.trim() || null,
              role,
              [CONTACT_PHONE_KEY]: toE164(phone),
            },
            emailRedirectTo: `${window.location.origin}/auth/confirm?next=${encodeURIComponent(target)}`,
          },
        });
        if (signUpError) throw signUpError;

        if (isTakenSignUp(data)) {
          setBusy(false);
          setError(EMAIL_TAKEN);
          return;
        }
        // "Confirm email" is on: the account waits for the code Supabase just mailed.
        if (!data.session) {
          setBusy(false);
          setAwaitingCode({ email: email.trim(), newPassword: true });
          return;
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError && isEmailNotConfirmed(signInError)) {
          // The password was right; only the address was never proved. Mail a fresh code. "One
          // a minute" means one went out moments ago, so the code step is still the answer.
          await resendSignUpEmail(supabase, email).catch((caught) => {
            if (!isEmailSentRecently(caught)) throw caught;
          });
          setBusy(false);
          setAwaitingCode({ email: email.trim(), newPassword: false });
          return;
        }
        if (signInError) throw signInError;
      }

      await landAfterAuth(router, target, phone);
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
      // Said the same way whether or not the address has an account.
      setInfo("If that email has an account, a reset link is on its way.");
    } catch (caught) {
      setError(friendlyAuthError(caught, EMAIL_SEND_FAILED));
    } finally {
      setBusy(false);
    }
  }

  if (awaitingCode) {
    return (
      <EmailCodeForm
        email={awaitingCode.email}
        onVerify={async (code) => {
          await verifySignUpEmail(createClient(), { ...awaitingCode, code, password });
          await landAfterAuth(router, target, phone);
        }}
        onResend={() => resendSignUpEmail(createClient(), awaitingCode.email)}
        onChangeEmail={() => setAwaitingCode(null)}
      />
    );
  }

  return (
    <form onSubmit={submit} className="gap-base flex flex-col">
      {signUp ? (
        <Field
          label="Your name"
          value={fullName}
          onChange={(v) => {
            setFullName(v);
            if (fieldErrors.name) setFieldErrors((e) => ({ ...e, name: null }));
          }}
          error={fieldErrors.name}
          autoComplete="name"
          prefix={<FieldIcon icon={Icons.person} />}
        />
      ) : null}

      {signUp ? (
        <BhutanPhoneField
          label="Mobile number"
          value={phone}
          onChange={setPhone}
          required
          showError={showPhoneError}
          hint="So the salon can reach you about a booking"
        />
      ) : null}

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
        required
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
        autoComplete={signUp ? "new-password" : "current-password"}
        // States the whole rule up front rather than letting somebody discover the letter and
        // the digit one refusal at a time.
        hint={signUp ? "At least 8 characters, with a letter and a number" : undefined}
        required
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

      {signUp ? null : (
        <button
          type="button"
          onClick={() => void forgot()}
          disabled={busy}
          className="text-body-sm text-rausch-cta min-h-12 self-end font-medium underline"
        >
          Forgot password?
        </button>
      )}

      {signUp ? <RolePicker value={role} onChange={setRole} /> : null}

      {error ? <FormNote kind="error">{error}</FormNote> : null}
      {info ? <FormNote kind="success">{info}</FormNote> : null}

      <Button type="submit" busy={busy} fullWidth className="mt-sm">
        {signUp ? "Create account" : "Sign in"}
      </Button>

      <p className="text-body-sm text-muted text-center">
        {signUp ? "Already have an account? " : "New here? "}
        <Link
          href={`/${signUp ? "sign-in" : "sign-up"}?next=${encodeURIComponent(target)}`}
          className="text-rausch-cta font-medium underline"
        >
          {signUp ? "Sign in" : "Create one"}
        </Link>
      </p>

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
    </form>
  );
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
