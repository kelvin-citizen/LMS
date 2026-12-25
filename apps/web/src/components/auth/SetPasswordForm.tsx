"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import Icon from "@/components/ui/Icon";
import { ApiError, authService } from "@/services";

const MIN_LENGTH = 10; // same rule as the API (POST /auth/set-password)

const inputCls =
  "w-full rounded-2xl border border-royal-100 bg-white py-3.5 pl-12 pr-12 text-royal-900 placeholder:text-slate-400 outline-none transition focus:border-royal-500 focus:ring-4 focus:ring-royal-100";

/** Finish an invite or a password reset with the token from the emailed link (?token=…). */
export default function SetPasswordForm() {
  const token = useSearchParams().get("token") ?? "";
  const [show, setShow] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    const confirm = String(form.get("confirm") ?? "");
    if (password.length < MIN_LENGTH) return setNotice(`Use at least ${MIN_LENGTH} characters.`);
    if (password !== confirm) return setNotice("The two passwords do not match.");

    setPending(true);
    setNotice(null);
    try {
      await authService.setPassword({ token, password });
      setDone(true);
    } catch (error) {
      if (error instanceof ApiError && error.fieldErrorMap().token) {
        setNotice("This link is not valid. Open the link from your email again, or ask the school office for a new one.");
      } else {
        setNotice(error instanceof ApiError ? (error.fieldErrorMap().password ?? error.message) : "Could not set your password. Please try again.");
      }
    } finally {
      setPending(false);
    }
  }

  if (!token) {
    return (
      <p role="status" className="mt-8 rounded-2xl bg-gold-50 px-4 py-3 text-sm font-medium text-royal-900 ring-1 ring-gold-300">
        This page needs the link from your email. Open the link in the email again, or ask the school office for a new one.
      </p>
    );
  }

  if (done) {
    return (
      <div className="mt-8 space-y-5">
        <p role="status" className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900 ring-1 ring-emerald-200">
          Your password is set. You can now sign in with it.
        </p>
        <Link
          href="/auth/login"
          className="group flex w-full items-center justify-center gap-2 rounded-2xl bg-gold-400 px-6 py-4 font-bold text-royal-900 shadow-lg shadow-gold-400/30 transition hover:-translate-y-0.5 hover:bg-gold-300"
        >
          Go to sign in
          <Icon name="arrow-right" className="h-5 w-5 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8 space-y-5">
      {(["password", "confirm"] as const).map((name) => (
        <div key={name}>
          <label htmlFor={name} className="mb-2 block text-sm font-semibold text-royal-900">
            {name === "password" ? "New password" : "Type it again"}
          </label>
          <div className="relative">
            <Icon name="lock" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
            <input
              id={name}
              name={name}
              type={show ? "text" : "password"}
              required
              minLength={MIN_LENGTH}
              autoComplete="new-password"
              placeholder={name === "password" ? `At least ${MIN_LENGTH} characters` : "Repeat the password"}
              className={inputCls}
            />
            {name === "password" && (
              <button
                type="button"
                onClick={() => setShow((v) => !v)}
                aria-label={show ? "Hide password" : "Show password"}
                className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-slate-500 transition hover:bg-royal-50 hover:text-royal-800"
              >
                <Icon name={show ? "eye-off" : "eye"} className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>
      ))}

      {notice && (
        <p role="status" className="rounded-2xl bg-gold-50 px-4 py-3 text-sm font-medium text-royal-900 ring-1 ring-gold-300">
          {notice}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="group flex w-full items-center justify-center gap-2 rounded-2xl bg-gold-400 px-6 py-4 font-bold text-royal-900 shadow-lg shadow-gold-400/30 transition hover:-translate-y-0.5 hover:bg-gold-300 disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? "Saving…" : "Set password"}
        <Icon name="arrow-right" className="h-5 w-5 transition-transform group-hover:translate-x-1" />
      </button>
    </form>
  );
}
