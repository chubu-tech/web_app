import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), replace: vi.fn(), push: vi.fn() }),
}));

import { AuthForm } from "./auth-form";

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

  it("sign-in asks for the mobile only", () => {
    const html = renderToStaticMarkup(<AuthForm mode="sign-in" next="/discover" />);
    expect(html).toContain("Mobile number");
    expect(html).toContain("Sign in to book and manage appointments.");
    expect(html).not.toContain("Your name");
  });

  it("offers no email or password, on either page", () => {
    for (const mode of ["sign-in", "sign-up"] as const) {
      const html = renderToStaticMarkup(<AuthForm mode={mode} next="/discover" />);
      expect(html).not.toMatch(/email|password/i);
    }
  });
});
