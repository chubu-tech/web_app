import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), replace: vi.fn(), push: vi.fn() }),
}));

import { AuthForm } from "./auth-form";
import { ConfirmEmail } from "./confirm-email";
import { EmailCodeForm } from "./email-code-form";

describe("email sign-in", () => {
  it("create account asks for name, mobile, email, password and role", () => {
    const html = renderToStaticMarkup(<AuthForm mode="sign-up" next="/discover" />);
    for (const s of ["Your name", "Mobile number", "+975", 'type="email"', 'type="password"', 'value="owner"']) expect(html).toContain(s);
    expect(html).not.toContain("Forgot password?");
  });

  it("sign-in offers Forgot password", () => {
    const html = renderToStaticMarkup(<AuthForm mode="sign-in" next="/discover" />);
    expect(html).toContain("Forgot password?");
    expect(html).not.toContain("Your name");
    expect(html).not.toContain("Mobile number");
  });

  it("the code step names the address and holds the resend for a minute", () => {
    const html = renderToStaticMarkup(
      <EmailCodeForm email="a@b.com" onVerify={vi.fn()} onResend={vi.fn()} onChangeEmail={vi.fn()} />,
    );
    expect(html).toContain("a@b.com");
    expect(html).toContain('autoComplete="one-time-code"');
    expect(html).toContain("Send a new code in 60s");
  });

  it("the emailed link shows a button and spends nothing by itself", () => {
    const html = renderToStaticMarkup(<ConfirmEmail tokenHash="h" type="signup" next="/discover" />);
    expect(html).toContain("Confirm my email");
    expect(renderToStaticMarkup(<ConfirmEmail tokenHash={null} type="signup" next="/" />)).toContain("expired");
  });
});
