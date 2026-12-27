import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), replace: vi.fn(), push: vi.fn() }),
}));
// The sheet portals into document.body; render its children inline for a string render.
vi.mock("@/components/ui/sheet", () => ({
  Sheet: ({ title, children }: { title: string; children: React.ReactNode }) => (
    <section>
      <h2>{title}</h2>
      {children}
    </section>
  ),
}));

import { GuestWall } from "./guest-wall";

describe("GuestWall", () => {
  const html = renderToStaticMarkup(
    <GuestWall open onClose={() => {}} action="book" onUpgraded={() => {}} next="/salon/1" />,
  );

  it("offers the phone form only — no email, no password, no 'Use email instead'", () => {
    expect(html).toContain("Create an account to book this appointment");
    expect(html).toContain("Mobile number");
    expect(html).toContain("Your name");
    expect(html).not.toContain('type="email"');
    expect(html).not.toContain('type="password"');
    expect(html).not.toContain("Use email instead");
  });

  it("still lets a returning customer sign in instead", () => {
    expect(html).toContain("/sign-in?next=%2Fsalon%2F1");
  });
});
