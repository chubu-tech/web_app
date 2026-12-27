import type { Metadata } from "next";
import { ConfirmEmail } from "@/components/auth/confirm-email";
import { DEFAULT_NEXT, safeNext } from "@/lib/next-path";

export const metadata: Metadata = {
  title: "Confirm your email",
  robots: { index: false, follow: false },
};

/**
 * Where the link in a verification email lands (`docs/auth-emails.md`).
 *
 * A page with a button rather than a route that verifies on GET: mail scanners open every link
 * before the person does, and the token works once. Opening this spends nothing.
 */
export default async function ConfirmEmailPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const one = (k: string) => {
    const v = params[k];
    return Array.isArray(v) ? v[0] : v;
  };
  const type = one("type");
  return (
    <ConfirmEmail
      tokenHash={one("token_hash") ?? null}
      type={type === "signup" || type === "email_change" ? type : null}
      next={safeNext(one("next") ?? DEFAULT_NEXT)}
    />
  );
}
