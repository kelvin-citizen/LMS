"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createContext, useContext, useState, type ReactNode } from "react";
import { ApiError } from "@/services";
import type { Me, Permission } from "@/types/api";

/**
 * Client-side state for the admin portal: the signed-in person (read once by the layout) and the
 * TanStack Query cache. Pages read their data with useQuery(adminQuery(...)), so a page opened
 * before shows its cached data at once and refreshes in the background.
 */
const SessionContext = createContext<Me | null>(null);

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Fresh for 30 s: going back and forth between pages does not refetch.
        staleTime: 30_000,
        // Kept for 10 min after the last screen using it closes.
        gcTime: 10 * 60_000,
        refetchOnWindowFocus: true,
        // Retry network and server errors once; a 4xx answer will not change on retry.
        retry: (count, error) => !(error instanceof ApiError && error.status >= 400 && error.status < 500) && count < 1,
      },
    },
  });
}

export function AdminProviders({ me, children }: { me: Me; children: ReactNode }) {
  const [queryClient] = useState(makeQueryClient);
  return (
    <SessionContext.Provider value={me}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </SessionContext.Provider>
  );
}

/** The signed-in admin. Only inside the admin layout. */
export function useAdminMe(): Me {
  const me = useContext(SessionContext);
  if (!me) throw new Error("useAdminMe() is only available inside the admin layout.");
  return me;
}

/** Can this admin open the area? Administrators can open everything. */
export function useCan(permission: Permission) {
  const me = useAdminMe();
  return me.permissions === "all" || me.permissions.includes(permission);
}
