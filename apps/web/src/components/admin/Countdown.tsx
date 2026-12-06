"use client";

import { useEffect, useState } from "react";
import Icon from "@/components/ui/Icon";
import { formatCountdown } from "@/utils/learning-data";

/**
 * Current time, ticking every second in the browser. Until the page has mounted it returns
 * `fallback` (the server's sample base time), so server and browser render the same HTML.
 */
export function useNow(fallback: number, intervalMs = 1000): number {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now ?? fallback;
}

/** "Closes in 2h 14m" style chip. Turns red in the last hour. */
export function CountdownChip({
  target,
  now,
  label,
  endedLabel,
}: {
  target: string;
  now: number;
  label: string;
  endedLabel: string;
}) {
  const ms = Date.parse(target) - now;
  const ended = ms <= 0;
  const urgent = !ended && ms < 3_600_000;
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${
        ended ? "bg-slate-100 text-slate-500" : urgent ? "bg-rose-50 text-rose-700" : "bg-royal-50 text-royal-800"
      }`}
    >
      <Icon name="clock" className="h-3.5 w-3.5" />
      {ended ? endedLabel : `${label} ${formatCountdown(ms)}`}
    </span>
  );
}
