import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import AuthShell from "@/components/auth/AuthShell";
import LoginForm from "@/components/auth/LoginForm";
import { SCHOOL_FULL_NAME } from "@/utils/home-content";

export const metadata: Metadata = {
  title: "Staff Login",
  description: `Sign in to the ${SCHOOL_FULL_NAME} staff portal.`,
};

export default function LoginPage() {
  return (
    <AuthShell title="Staff sign in" description="Use the email and password provided by the school.">
      <Suspense>
        <LoginForm />
      </Suspense>

      <p className="mt-10 text-center text-sm text-slate-600">
        Not a staff member?{" "}
        <Link href="/" className="font-bold text-royal-700 hover:text-royal-500">
          Return to the website
        </Link>
      </p>
    </AuthShell>
  );
}
