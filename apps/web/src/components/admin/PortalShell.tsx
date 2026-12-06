"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Avatar } from "@/components/admin/ui";
import Icon from "@/components/ui/Icon";
import type { AdminNavGroup } from "@/types/admin";
import { ACADEMIC_YEAR, CURRENT_TERM } from "@/utils/admin-data";
import { SCHOOL_NAME } from "@/utils/home-content";

// Shared shell for the admin portal (/admin) and the staff portal (/staff): sidebar, top bar and
// mobile menu. Each portal's layout passes its own navigation and signed-in user.

export interface PortalShellProps {
  /** Shown under the school name, e.g. "Admin portal". */
  label: string;
  /** Dashboard path; it is only highlighted on an exact match. */
  homeHref: string;
  nav: AdminNavGroup[];
  /** Signed-in user. Will come from the session once auth exists. */
  user: { name: string; role: string };
  searchPlaceholder: string;
  children: ReactNode;
}

function isActive(pathname: string, href: string, homeHref: string) {
  return href === homeHref ? pathname === homeHref : pathname === href || pathname.startsWith(`${href}/`);
}

function Sidebar({
  pathname,
  onNavigate,
  label,
  homeHref,
  nav,
}: Pick<PortalShellProps, "label" | "homeHref" | "nav"> & { pathname: string; onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col bg-royal-950 text-royal-100">
      <Link href={homeHref} onClick={onNavigate} className="flex items-center gap-3 px-6 py-6">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white p-1.5 shadow">
          <Image src="/childtime-crest.svg" alt="" width={32} height={38} className="h-auto w-6" />
        </span>
        <span className="leading-tight">
          <span className="block font-display text-[15px] font-semibold text-white">{SCHOOL_NAME}</span>
          <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-300">{label}</span>
        </span>
      </Link>

      <nav aria-label={label} className="flex-1 space-y-6 overflow-y-auto px-3 pb-6">
        {nav.map((group) => (
          <div key={group.title}>
            <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-royal-300/60">{group.title}</p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = isActive(pathname, item.href, homeHref);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                        active ? "bg-white/10 text-white" : "text-royal-100/75 hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      {active && <span className="absolute -left-3 top-2 bottom-2 w-1 rounded-r-full bg-gold-400" />}
                      <Icon
                        name={item.icon}
                        className={`h-5 w-5 ${active ? "text-gold-400" : "text-royal-300/70 group-hover:text-royal-100"}`}
                      />
                      <span className="flex-1">{item.label}</span>
                      {item.badge ? (
                        <span className="rounded-full bg-gold-400 px-2 py-0.5 text-[11px] font-bold text-royal-950">
                          {item.badge}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-3">
        <Link
          href="/"
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-royal-100/75 transition hover:bg-white/5 hover:text-white"
        >
          <Icon name="external" className="h-5 w-5 text-royal-300/70" />
          View website
        </Link>
        <Link
          href="/auth/login"
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-royal-100/75 transition hover:bg-white/5 hover:text-white"
        >
          <Icon name="logout" className="h-5 w-5 text-royal-300/70" />
          Sign out
        </Link>
      </div>
    </div>
  );
}

export default function PortalShell({ label, homeHref, nav, user, searchPlaceholder, children }: PortalShellProps) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <div className="flex min-h-[100svh] flex-1 bg-slate-50">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        <Sidebar pathname={pathname} label={label} homeHref={homeHref} nav={nav} />
      </aside>

      {/* Mobile sidebar */}
      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 bg-royal-950/50"
          />
          <div className="relative h-full w-72 max-w-[85vw] shadow-2xl">
            <Sidebar pathname={pathname} label={label} homeHref={homeHref} nav={nav} onNavigate={() => setMenuOpen(false)} />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-royal-100/70 bg-white/85 px-4 backdrop-blur sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-royal-900 hover:bg-royal-50 lg:hidden"
          >
            <Icon name="menu" className="h-5 w-5" />
          </button>

          <div className="relative hidden max-w-md flex-1 md:block">
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              placeholder={searchPlaceholder}
              aria-label="Search the portal"
              className="w-full rounded-xl bg-slate-100 py-2.5 pl-9 pr-3 text-sm text-royal-950 outline-none ring-royal-200 transition placeholder:text-slate-400 focus:bg-white focus:ring-2"
            />
          </div>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <span className="hidden items-center gap-2 rounded-full bg-royal-50 px-3 py-1.5 text-xs font-semibold text-royal-800 sm:inline-flex">
              <Icon name="calendar" className="h-3.5 w-3.5" />
              {CURRENT_TERM} · {ACADEMIC_YEAR}
            </span>
            <button
              type="button"
              aria-label="Notifications"
              className="relative flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-royal-50 hover:text-royal-900"
            >
              <Icon name="bell" className="h-5 w-5" />
              <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" />
            </button>
            <div className="flex items-center gap-3 border-l border-royal-100 pl-3">
              <Avatar name={user.name} size="sm" />
              <div className="hidden leading-tight sm:block">
                <p className="text-sm font-semibold text-royal-950">{user.name}</p>
                <p className="text-xs text-slate-500">{user.role}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-8 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
