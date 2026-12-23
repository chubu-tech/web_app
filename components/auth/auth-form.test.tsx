import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), replace: vi.fn(), push: vi.fn() }),
}));

import { AuthForm, EmailSignInForm } from "./auth-form";

describe("AuthForm", () => {
  it("create account is phone-only: name, role, mobile — no email, no password", () => {
    const html = renderToStaticMarkup(<AuthForm mode="sign-up" next="/discover" />);
    expect(html).toContain("Your name");
    expect(html).toContain("Mobile number");
    expect(html).toContain("+975");
    expect(html).toContain('value="owner"');
    expect(html).not.toContain('type="email"');
    expect(html).not.toContain('type="password"');
    expect(html).toContain("Send code");
  });

  it("sign-in opens on the phone form with email behind a link", () => {
    const html = renderToStaticMarkup(<AuthForm mode="sign-in" next="/discover" />);
    expect(html).toContain("Mobile number");
    expect(html).toContain("Use email instead");
    expect(html).not.toContain('type="email"');
    expect(html).not.toContain("Your name");
  });

  // QA 2026-12-23: /sign-up in email mode kept "Create an account…" above a sign-in-only form.
  it("the intro matches the form: create on the phone form, sign in on the email one", () => {
    const phone = renderToStaticMarkup(<AuthForm mode="sign-up" next="/discover" />);
    expect(phone).toContain("Create an account to book appointments, or to run your salon.");
    const email = renderToStaticMarkup(<AuthForm mode="sign-up" next="/discover" initialMethod="email" />);
    expect(email).not.toMatch(/Create an account/);
    expect(email).toContain("Sign in with the email and password on your account.");
    expect(email).toContain('type="email"');
    const signIn = renderToStaticMarkup(<AuthForm mode="sign-in" next="/discover" />);
    expect(signIn).toContain("Sign in to book and manage appointments.");
  });

  it("no email sign-up path renders anywhere", () => {
    for (const mode of ["sign-in", "sign-up"] as const) {
      const html = renderToStaticMarkup(<AuthForm mode={mode} next="/discover" />);
      expect(html).not.toMatch(/sign up with email|new-password/i);
    }
  });
});

describe("EmailSignInForm", () => {
  it("is email + password with only Sign in, and a Forgot password link", () => {
    const html = renderToStaticMarkup(<EmailSignInForm onSignedIn={() => {}} />);
    expect(html).toContain('type="email"');
    expect(html).toContain('type="password"');
    expect(html).toContain("current-password");
    expect(html).toContain("Sign in");
    expect(html).toContain("Forgot password?");
    expect(html).not.toContain("Create account");
  });
});
