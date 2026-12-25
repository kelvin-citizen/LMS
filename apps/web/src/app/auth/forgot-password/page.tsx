import type { Metadata } from "next";
import Link from "next/link";
import AuthShell from "@/components/auth/AuthShell";
import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm";

export const metadata: Metadata = { title: "Forgot password", robots: { index: false, follow: false } };

export default function ForgotPasswordPage() {
  return (
    <AuthShell title="Forgot your password?" description="Enter your staff email and we will send you a link to choose a new one.">
      <ForgotPasswordForm />
      <p className="mt-10 text-center text-sm text-slate-600">
        Remembered it?{" "}
        <Link href="/auth/login" className="font-bold text-royal-700 hover:text-royal-500">
          Back to sign in
        </Link>
      </p>
    </AuthShell>
  );
}
