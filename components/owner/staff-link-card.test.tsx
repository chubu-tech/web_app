import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), replace: vi.fn(), push: vi.fn() }),
}));

import { pendingInviteFromRow } from "@/lib/api/staff-invites";
import { StaffLinkCard } from "./staff-link-card";

const row = { id: "inv1", created_at: "2026-12-11T04:00:00Z", expires_at: "2026-12-18T04:00:00Z" };

describe("StaffLinkCard", () => {
  it("a new invite is by phone only", () => {
    const html = renderToStaticMarkup(
      <StaffLinkCard staffId="s1" linkedProfileId={null} pendingInvite={null} />,
    );
    expect(html).toContain("Their mobile number");
    expect(html).toContain("+975");
    expect(html).not.toContain('type="email"');
    expect(html).toContain("Send invite");
  });

  it("a pending phone invite reads 'Invite sent to +975 …', never null", () => {
    const html = renderToStaticMarkup(
      <StaffLinkCard
        staffId="s1"
        linkedProfileId={null}
        pendingInvite={pendingInviteFromRow({ ...row, email: null, phone: "+97517111111" })}
      />,
    );
    expect(html).toMatch(/Invite sent to <span[^>]*>\+975 17 11 11 11<\/span>/);
    expect(html).not.toContain("null");
  });

  it("a pending email invite (sent before 1.9.0) still reads its address", () => {
    const html = renderToStaticMarkup(
      <StaffLinkCard
        staffId="s1"
        linkedProfileId={null}
        pendingInvite={pendingInviteFromRow({ ...row, email: "pema@test.dev", phone: null })}
      />,
    );
    expect(html).toMatch(/Invite sent to <span[^>]*>pema@test\.dev<\/span>/);
  });
});
