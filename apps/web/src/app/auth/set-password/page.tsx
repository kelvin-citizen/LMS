import type { Metadata } from "next";
import { Suspense } from "react";
import AuthShell from "@/components/auth/AuthShell";
import SetPasswordForm from "@/components/auth/SetPasswordForm";

export const metadata: Metadata = { title: "Set your password", robots: { index: false, follow: false } };

// Opened from the invite and password-reset emails: /auth/set-password?token=…
export default function SetPasswordPage() {
  return (
    <AuthShell title="Choose your password" description="Set a password for your school portal account. You will use it with your email to sign in.">
      <Suspense>
        <SetPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
