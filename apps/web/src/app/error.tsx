"use client";

import Link from "next/link";
import { useEffect } from "react";

/**
 * Catches errors no inner page handled, including the admin layout's session check (the admin
 * area's own error.tsx sits inside that layout, so it cannot catch it). The usual cause in
 * development is the API restarting; "Try again" works once it is back.
 */
export default function RootError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const unreachable = /reach the server|connection/i.test(error.message);

  return (
    <main className="flex flex-1 items-center justify-center bg-slate-50 px-6 py-20">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-royal-100">
        <h1 className="font-display text-xl font-semibold text-royal-950">
          {unreachable ? "The school system is not responding" : "Something went wrong"}
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {unreachable
            ? "We could not reach the school system. It may be restarting: wait a moment, then try again."
            : "This page could not be shown. Try again, or go back to the home page."}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => retry()}
            className="rounded-xl bg-royal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-royal-700"
          >
            Try again
          </button>
          <Link href="/" className="rounded-xl px-4 py-2.5 text-sm font-semibold text-royal-700 hover:bg-royal-50">
            Home page
          </Link>
        </div>
      </div>
    </main>
  );
}
