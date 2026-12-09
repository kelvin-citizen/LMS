"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Button, Card } from "@/components/admin/ui";

// A page's data could not be loaded (API down, or the request was refused).
export default function AdminError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Card className="mx-auto max-w-lg p-8 text-center">
      <h1 className="font-display text-xl font-semibold text-royal-950">This page could not be loaded</h1>
      <p className="mt-2 text-sm text-slate-600">
        {process.env.NODE_ENV === "production"
          ? "The school system did not respond. Check your connection and try again."
          : error.message}
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <Button onClick={() => retry()}>Try again</Button>
        <Link href="/admin" className="rounded-xl px-4 py-2.5 text-sm font-semibold text-royal-700 hover:bg-royal-50">
          Back to dashboard
        </Link>
      </div>
    </Card>
  );
}
