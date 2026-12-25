"use client";

import { useState, type FormEvent } from "react";
import Icon from "@/components/ui/Icon";
import { ApiError, authService } from "@/services";

/** Ask for a reset link. The API answers the same whether or not the email has an account. */
export default function ForgotPasswordForm() {
  const [notice, setNotice] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    setPending(true);
    setNotice(null);
    try {
      await authService.forgotPassword(email);
      setSent(true);
    } catch (error) {
      setNotice(error instanceof ApiError ? error.message : "Could not send the link. Please try again.");
    } finally {
      setPending(false);
    }
  }

  if (sent) {
    return (
      <p role="status" className="mt-8 rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900 ring-1 ring-emerald-200">
        If that email belongs to a portal account, a link to choose a new password is on its way. It works for 2 hours. Check
        your spam folder if it does not arrive in a few minutes.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8 space-y-5">
      <div>
        <label htmlFor="email" className="mb-2 block text-sm font-semibold text-royal-900">
          Staff email
        </label>
        <div className="relative">
          <Icon name="mail" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="name@childtimeprep.edu.gh"
            className="w-full rounded-2xl border border-royal-100 bg-white py-3.5 pl-12 pr-4 text-royal-900 placeholder:text-slate-400 outline-none transition focus:border-royal-500 focus:ring-4 focus:ring-royal-100"
          />
        </div>
      </div>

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
        {pending ? "Sending…" : "Send me a link"}
        <Icon name="arrow-right" className="h-5 w-5 transition-transform group-hover:translate-x-1" />
      </button>
    </form>
  );
}
