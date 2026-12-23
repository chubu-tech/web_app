import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

import { ResetPasswordView } from "./reset-password-form";

const base = {
  password: "",
  confirm: "",
  problems: { password: null, confirm: null },
  error: null,
  busy: false,
  onPassword: () => {},
  onConfirm: () => {},
  onSubmit: () => {},
};

describe("ResetPasswordView", () => {
  it("a recovery session shows the form", () => {
    const html = renderToStaticMarkup(<ResetPasswordView {...base} phase="form" />);
    expect(html).toContain("New password");
    expect(html).toContain("Confirm new password");
    expect(html).toContain('type="password"');
    expect(html).toContain("Change password");
  });

  it("shows the mismatch and short-password errors on their fields", () => {
    const html = renderToStaticMarkup(
      <ResetPasswordView
        {...base}
        phase="form"
        problems={{ password: "Use at least 8 characters.", confirm: "The two passwords don't match." }}
      />,
    );
    expect(html).toContain("Use at least 8 characters.");
    expect(html).toContain("The two passwords don&#x27;t match.");
  });

  it("says the password changed, with a way to sign in here", () => {
    const html = renderToStaticMarkup(<ResetPasswordView {...base} phase="done" />);
    expect(html).toContain("Password changed — sign in in the app or here");
    expect(html).toContain('href="/sign-in"');
  });

  it("no recovery session: the link has expired", () => {
    const html = renderToStaticMarkup(<ResetPasswordView {...base} phase="expired" />);
    expect(html).toContain("This link has expired");
    expect(html).not.toContain('type="password"');
  });

  it("checks quietly before deciding", () => {
    const html = renderToStaticMarkup(<ResetPasswordView {...base} phase="checking" />);
    expect(html).toContain("Checking your link");
    expect(html).not.toContain("This link has expired");
  });
});
