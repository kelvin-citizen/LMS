"use client";

import type { UseQueryResult } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { Button, Card } from "@/components/admin/ui";
import { ApiError } from "@/services";

type Queries = Record<string, UseQueryResult<unknown, Error>>;
type Data<Q extends Queries> = { [K in keyof Q]: Exclude<Q[K]["data"], undefined> };

/**
 * Renders children once every query has data, with the page's loading skeleton until then and
 * a friendly error (with "Try again") if one fails. A 404 shows "not found"; a 401 goes to sign-in.
 *
 *   <Loaded queries={{ staff, reference }} fallback={<ListSkeleton />}>
 *     {({ staff, reference }) => <StaffView staff={staff} classes={reference.classes} />}
 *   </Loaded>
 *
 * Data already in the cache renders at once, even while it refreshes in the background.
 */
export function Loaded<Q extends Queries>({
  queries,
  fallback,
  notFound = "This record could not be found. It may have been removed.",
  children,
}: {
  queries: Q;
  fallback: ReactNode;
  notFound?: string;
  children: (data: Data<Q>) => ReactNode;
}) {
  const list = Object.values(queries);
  const failed = list.find((q) => q.isError && q.data === undefined);
  if (failed) return <QueryError error={failed.error ?? new Error("Could not load this page.")} notFound={notFound} retry={() => list.forEach((q) => q.isError && q.refetch())} />;
  if (list.some((q) => q.data === undefined)) return <>{fallback}</>;
  return <>{children(Object.fromEntries(Object.entries(queries).map(([k, q]) => [k, q.data])) as Data<Q>)}</>;
}

export function QueryError({ error, retry, notFound }: { error: Error; retry: () => void; notFound?: string }) {
  const router = useRouter();
  const api = error instanceof ApiError ? error : null;
  useEffect(() => {
    if (api?.isUnauthorized) router.replace(`/auth/login?next=${encodeURIComponent(window.location.pathname)}`);
  }, [api, router]);

  if (api?.isUnauthorized) return null;
  const title = api?.isNotFound ? "Not found" : api?.isForbidden ? "You don't have access" : "This page could not be loaded";
  const detail = api?.isNotFound
    ? notFound
    : api?.isForbidden
      ? "Your role does not include this area. Ask an administrator if you need it."
      : api?.isNetworkError
        ? "The school system did not respond. Check your connection and try again."
        : error.message;

  return (
    <Card className="mx-auto mt-6 max-w-lg p-8 text-center">
      <h1 className="font-display text-xl font-semibold text-royal-950">{title}</h1>
      <p className="mt-2 text-sm text-slate-600">{detail}</p>
      <div className="mt-6 flex justify-center gap-3">
        {!api?.isNotFound && !api?.isForbidden && <Button onClick={retry}>Try again</Button>}
        <Link href="/admin" className="rounded-xl px-4 py-2.5 text-sm font-semibold text-royal-700 hover:bg-royal-50">
          Back to dashboard
        </Link>
      </div>
    </Card>
  );
}
