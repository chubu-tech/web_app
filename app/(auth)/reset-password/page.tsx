import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export const metadata: Metadata = {
  title: "Reset your password",
  robots: { index: false, follow: false },
};

/**
 * Where the password-reset email lands (D20) — for email accounts made before sign-up went
 * phone-only. Everything happens in the browser: the link's token is read from the URL there,
 * and nothing about it reaches a server component. See `lib/password-reset.ts`.
 */
export default function ResetPasswordPage() {
  return <ResetPasswordForm />;
}
