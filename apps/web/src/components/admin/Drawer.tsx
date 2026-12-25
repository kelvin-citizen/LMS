"use client";

import { useEffect, type ReactNode } from "react";
import Icon from "@/components/ui/Icon";

// Slide-over panel used for add/edit forms and record details.
export default function Drawer({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  /** "lg" for long forms such as the weekly notes editor. */
  size?: "md" | "lg";
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={title}>
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 bg-royal-950/40 backdrop-blur-[2px]"
      />
      <div className={`relative flex h-full w-full flex-col bg-white shadow-2xl ${size === "lg" ? "max-w-3xl" : "max-w-lg"}`}>
        <header className="flex items-start justify-between gap-4 border-b border-royal-50 px-6 py-5">
          <div>
            <h2 className="font-display text-xl font-semibold text-royal-950">{title}</h2>
            {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-royal-50 hover:text-royal-900"
          >
            <Icon name="close" className="h-5 w-5" />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-6 py-6">{children}</div>
        {footer && <footer className="flex justify-end gap-2 border-t border-royal-50 px-6 py-4">{footer}</footer>}
      </div>
    </div>
  );
}
