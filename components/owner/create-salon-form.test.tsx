import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), replace: vi.fn(), push: vi.fn() }),
}));

import { CreateSalonForm } from "./create-salon-form";

describe("CreateSalonForm", () => {
  // QA Q2 (2026-12-23): an owner who signed up with their phone is never asked to verify it
  // again, so the salon's number has to default to theirs when the form opens.
  it("prefills the salon phone with the owner's verified number", () => {
    const html = renderToStaticMarkup(<CreateSalonForm isFirst defaultPhone="+97517123456" />);
    expect(html).toMatch(/type="tel"[^>]*value="\+97517123456"|value="\+97517123456"[^>]*type="tel"/);
  });

  it("leaves the phone blank for an owner without a verified number", () => {
    const html = renderToStaticMarkup(<CreateSalonForm isFirst defaultPhone={null} />);
    expect(html).not.toContain("+97517123456");
  });
});
