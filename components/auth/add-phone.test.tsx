import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), replace: vi.fn(), push: vi.fn() }),
}));
vi.mock("@/components/ui/sheet", () => ({
  Sheet: ({ open, title, children }: { open: boolean; title: string; children: React.ReactNode }) =>
    open ? (
      <section role="dialog">
        <h2>{title}</h2>
        {children}
      </section>
    ) : null,
}));

import { AddPhonePrompt, PhoneBanner, VerifyMobileRow } from "./add-phone";

describe("AddPhonePrompt (customers)", () => {
  it("asks with the contract's words and can be dismissed", () => {
    const html = renderToStaticMarkup(<AddPhonePrompt />);
    expect(html).toContain("Add your mobile number");
    expect(html).toContain("You&#x27;ll sign in with it next time.");
    expect(html).toContain("Add number");
    expect(html).toContain("Not now");
  });
});

describe("PhoneBanner (owners and staff)", () => {
  const html = renderToStaticMarkup(<PhoneBanner />);

  it("says why and offers Add", () => {
    expect(html).toContain("Add your mobile number to keep your salon account secure.");
    expect(html).toContain(">Add<");
  });

  it("never blocks and can't be dismissed: no dialog, no close button", () => {
    expect(html).not.toContain('role="dialog"');
    expect(html).not.toMatch(/dismiss|close|not now/i);
  });
});

describe("VerifyMobileRow (settings)", () => {
  it("offers Verify when there is no verified number", () => {
    const html = renderToStaticMarkup(<VerifyMobileRow phone={null} />);
    expect(html).toContain("Mobile number");
    expect(html).toContain("Verify");
  });

  it("shows the verified number instead", () => {
    const html = renderToStaticMarkup(<VerifyMobileRow phone="+975 17 12 34 56" />);
    expect(html).toContain("+975 17 12 34 56");
    expect(html).not.toContain(">Verify<");
  });
});
