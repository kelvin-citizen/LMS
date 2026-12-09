"use client";

import { useIsFetching } from "@tanstack/react-query";

/** A thin bar along the top while any data refreshes in the background. */
export function FetchingBar() {
  const fetching = useIsFetching({ queryKey: ["admin"] }) > 0;
  return (
    <div aria-hidden className={`pointer-events-none fixed inset-x-0 top-0 z-[60] h-0.5 overflow-hidden transition-opacity ${fetching ? "opacity-100" : "opacity-0"}`}>
      <div className="h-full w-1/3 animate-fetching bg-gold-400" />
    </div>
  );
}
