"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { ApiError } from "@/services";

/**
 * Run a service call from a Client Component with try/catch: shows the success toast, keeps the
 * error message and field errors for the form, then marks the cached admin data stale so the
 * screens on show refetch it (TanStack Query; see components/admin/data/admin-query.ts).
 *
 *   const { run, pending, error, fieldErrors, toast, setToast } = useApiAction();
 *   await run(() => studentsService.update(id, input), { success: "Saved" });
 *   <Toast message={toast} onDone={() => setToast(null)} />
 *
 * run() resolves to the call's result, or undefined when it failed.
 */
export function useApiAction() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<string | null>(null);

  const run = useCallback(
    async <T,>(call: () => Promise<T>, opts: { success?: string; refresh?: boolean } = {}): Promise<T | undefined> => {
      setPending(true);
      setError(null);
      setFieldErrors({});
      try {
        const result = await call();
        if (opts.success) setToast(opts.success);
        if (opts.refresh !== false) void queryClient.invalidateQueries({ queryKey: ["admin"] });
        return result;
      } catch (err) {
        if (err instanceof ApiError) {
          setError(err.message);
          setFieldErrors(err.fieldErrorMap());
          if (err.isUnauthorized) router.replace("/auth/login?next=/admin");
        } else {
          setError("Something went wrong. Please try again.");
        }
        return undefined;
      } finally {
        setPending(false);
      }
    },
    [router, queryClient],
  );

  const clearError = useCallback(() => {
    setError(null);
    setFieldErrors({});
  }, []);

  return { run, pending, error, fieldErrors, toast, setToast, clearError };
}
