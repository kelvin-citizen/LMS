"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Avatar } from "@/components/admin/ui";
import Icon from "@/components/ui/Icon";
import type { AdminNavGroup, PortalNotification } from "@/types/admin";
import { authService, notificationsService } from "@/services";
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
  searchPlaceholder?: string;
  /** Page that shows search results (?q=). The search box is hidden when there is none. */
  searchHref?: string;
  notifications?: PortalNotification[];
  /** Term badge in the top bar, e.g. "First Term · 2026/2027". Defaults to the sample term. */
  term?: string;
  /**
   * The portal is backed by the API: "Sign out" ends the session and the bell marks items as read
   * on the server. Portals still on sample data leave this off.
   */
  live?: boolean;
  children: ReactNode;
}

function NotificationsMenu({ items, live }: { items: PortalNotification[]; live?: boolean }) {
  const [open, setOpen] = useState(false);
  const [read, setRead] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const unread = read ? 0 : items.filter((n) => n.unread).length;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="relative flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-royal-50 hover:text-royal-900"
      >
        <Icon name="bell" className="h-5 w-5" />
        {unread > 0 && <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" />}
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-40 w-[22rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-royal-100">
          <div className="flex items-center justify-between border-b border-royal-50 px-4 py-3">
            <p className="font-bold text-royal-950">Notifications</p>
            {unread > 0 && (
              <button
                type="button"
                onClick={() => {
                  setRead(true);
                  // The badge clears straight away; a failed request only means it reappears on reload.
                  if (live) notificationsService.markAllRead().catch(() => undefined);
                }} className="text-xs font-semibold text-royal-600 hover:text-royal-800">
                Mark all as read
              </button>
            )}
          </div>
          {items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-slate-500">You&apos;re all caught up.</p>
          ) : (
            <ul className="max-h-96 divide-y divide-royal-50 overflow-y-auto">
              {items.map((n) => (
                <li key={n.id}>
                  <Link
                    href={n.href}
                    onClick={() => {
                      setOpen(false);
                      if (live && n.unread && !read) notificationsService.markRead(n.id).catch(() => undefined);
                    }} className="flex gap-3 px-4 py-3 hover:bg-slate-50">
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.unread && !read ? "bg-royal-600" : "bg-transparent"}`} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-royal-950">{n.title}</span>
                      <span className="block truncate text-xs text-slate-500">{n.detail}</span>
                      <span className="mt-0.5 block text-[11px] text-slate-400">
                        {new Date(n.at).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Accra" })}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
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
  live,
}: Pick<PortalShellProps, "label" | "homeHref" | "nav" | "live"> & { pathname: string; onNavigate?: () => void }) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    try {
      await authService.logout();
    } catch {
      // Already signed out or the API is unreachable: either way, go to the sign-in page.
    }
    router.replace("/auth/login");
    router.refresh();
  }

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
        {live ? (
          <button
            type="button"
            onClick={signOut}
            disabled={signingOut}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-royal-100/75 transition hover:bg-white/5 hover:text-white disabled:opacity-60"
          >
            <Icon name="logout" className="h-5 w-5 text-royal-300/70" />
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
        ) : (
          <Link
            href="/auth/login"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-royal-100/75 transition hover:bg-white/5 hover:text-white"
          >
            <Icon name="logout" className="h-5 w-5 text-royal-300/70" />
            Sign out
          </Link>
        )}
      </div>
    </div>
  );
}

export default function PortalShell({
  label,
  homeHref,
  nav,
  user,
  searchPlaceholder,
  searchHref,
  notifications = [],
  term,
  live,
  children,
}: PortalShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <div className="flex min-h-[100svh] flex-1 bg-slate-50 print:bg-white">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block print:hidden">
        <Sidebar pathname={pathname} label={label} homeHref={homeHref} nav={nav} live={live} />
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
            <Sidebar pathname={pathname} label={label} homeHref={homeHref} nav={nav} live={live} onNavigate={() => setMenuOpen(false)} />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col lg:pl-64 print:pl-0">
        <header className="sticky top-0 z-20 flex h-16 print:hidden items-center gap-3 border-b border-royal-100/70 bg-white/85 px-4 backdrop-blur sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-royal-900 hover:bg-royal-50 lg:hidden"
          >
            <Icon name="menu" className="h-5 w-5" />
          </button>

          {searchHref && (
            <form
              role="search"
              className="relative hidden max-w-md flex-1 md:block"
              onSubmit={(e) => {
                e.preventDefault();
                const q = String(new FormData(e.currentTarget).get("q") ?? "").trim();
                if (q) router.push(`${searchHref}?q=${encodeURIComponent(q)}`);
              }}
            >
              <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                name="q"
                placeholder={searchPlaceholder}
                aria-label="Search the portal"
                className="w-full rounded-xl bg-slate-100 py-2.5 pl-9 pr-3 text-sm text-royal-950 outline-none ring-royal-200 transition placeholder:text-slate-400 focus:bg-white focus:ring-2"
              />
            </form>
          )}

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <span className="hidden items-center gap-2 rounded-full bg-royal-50 px-3 py-1.5 text-xs font-semibold text-royal-800 sm:inline-flex">
              <Icon name="calendar" className="h-3.5 w-3.5" />
              {term ?? `${CURRENT_TERM} · ${ACADEMIC_YEAR}`}
            </span>
            <NotificationsMenu items={notifications} live={live} />
            <div className="flex items-center gap-3 border-l border-royal-100 pl-3">
              <Avatar name={user.name} size="sm" />
              <div className="hidden leading-tight sm:block">
                <p className="text-sm font-semibold text-royal-950">{user.name}</p>
                <p className="text-xs text-slate-500">{user.role}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-8 sm:px-6 lg:px-8 print:p-0">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
