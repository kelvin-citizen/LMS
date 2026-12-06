"use client";

import { useEffect } from "react";
import Icon from "@/components/ui/Icon";

// Brief confirmation shown after a UI-only action ("Saved", "Sent"). Nothing is stored yet.
export default function Toast({ message, onDone }: { message: string | null; onDone: () => void }) {
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(onDone, 3200);
    return () => clearTimeout(t);
    // onDone is a state setter in practice; re-running only when the message changes is intended.
  }, [message]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!message) return null;
  return (
    <div
      role="status"
      className="fixed bottom-6 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-3 rounded-2xl bg-royal-950 px-5 py-3 text-sm font-medium text-white shadow-xl"
    >
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gold-400 text-royal-950">
        <Icon name="check" className="h-4 w-4" />
      </span>
      {message}
    </div>
  );
}
