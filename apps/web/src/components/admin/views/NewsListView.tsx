"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import Drawer from "@/components/admin/Drawer";
import FormError from "@/components/admin/FormError";
import Toast from "@/components/admin/Toast";
import { Badge, Button, ButtonLinkSmall, Card, EmptyState, Field, inputCls, PageHeader, SearchInput, type BadgeTone } from "@/components/admin/ui";
import { useApiAction } from "@/components/admin/useApiAction";
import Icon from "@/components/ui/Icon";
import { newsService } from "@/services";
import type { CalendarEvent, CalendarKind, NewsRow, NewsStatus } from "@/types/api";
import { calendarKindLabel, formatDay, formatDateTime, newsCategoryLabel, newsStatusLabel } from "@/utils/labels";

const statusTone: Record<NewsStatus, BadgeTone> = { published: "green", scheduled: "royal", draft: "gold" };
const KINDS: CalendarKind[] = ["event", "academic", "holiday", "meeting"];

function when(p: NewsRow) {
  if (p.status === "published" && p.publishAt) return `Published ${formatDay(p.publishAt)}`;
  if (p.status === "scheduled" && p.publishAt) return `Goes live ${formatDateTime(p.publishAt)}`;
  return `Edited ${formatDay(p.updatedAt)}`;
}

function eventDates(e: CalendarEvent) {
  if (!e.endDate || e.endDate === e.date) return formatDay(e.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  return `${formatDay(e.date, { day: "numeric", month: "short" })} – ${formatDay(e.endDate)}`;
}

export default function NewsListView({
  tab,
  status,
  q,
  posts,
  allPosts,
  events,
}: {
  tab: "posts" | "events";
  status: NewsStatus | "all";
  q: string;
  posts: NewsRow[];
  allPosts: NewsRow[];
  events: CalendarEvent[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(q);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | "new" | null>(null);
  const { run, pending, error, fieldErrors, toast, setToast, clearError } = useApiAction();

  /** Update the URL; the server loads the matching posts. */
  function setParams(changes: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  // Search as the person types, after a short pause.
  useEffect(() => {
    if (query.trim() === q) return;
    const t = setTimeout(() => setParams({ q: query.trim() || null }), 350);
    return () => clearTimeout(t);
  }, [query]); // eslint-disable-line react-hooks/exhaustive-deps

  const featured = allPosts.filter((p) => p.featured && p.status === "published");
  const ev = editingEvent && editingEvent !== "new" ? editingEvent : null;

  function openEvent(next: CalendarEvent | "new" | null) {
    clearError();
    setEditingEvent(next);
  }

  async function saveEvent(form: HTMLFormElement) {
    const d = new FormData(form);
    const input = {
      title: String(d.get("title") ?? "").trim(),
      date: String(d.get("date")),
      endDate: String(d.get("endDate") ?? "") || null,
      kind: d.get("kind") as CalendarKind,
      description: String(d.get("description") ?? "").trim() || null,
      isPublic: d.get("isPublic") === "on",
    };
    const saved = await run(() => (ev ? newsService.updateEvent(ev.id, input) : newsService.createEvent(input)), { success: "Event saved" });
    if (saved) setEditingEvent(null);
  }

  return (
    <>
      <PageHeader
        title="Website news"
        description="Posts and events shown to the public on the News page and the home page. For notices to parents and staff, use Announcements."
        actions={
          <>
            <ButtonLinkSmall href="/news" variant="outline" icon="external">
              View on website
            </ButtonLinkSmall>
            {tab === "posts" ? (
              <ButtonLinkSmall href="/admin/news/new" icon="plus">
                New post
              </ButtonLinkSmall>
            ) : (
              <Button icon="plus" onClick={() => openEvent("new")}>
                Add event
              </Button>
            )}
          </>
        }
      />

      <div className="mb-6 flex gap-1 border-b border-royal-100">
        {(
          [
            ["posts", "News posts", allPosts.length],
            ["events", "Calendar events", events.length],
          ] as const
        ).map(([k, label, n]) => (
          <button
            key={k}
            type="button"
            onClick={() => setParams({ tab: k === "posts" ? null : k })}
            aria-pressed={tab === k}
            className={`-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
              tab === k ? "border-royal-700 text-royal-900" : "border-transparent text-slate-500 hover:text-royal-900"
            }`}
          >
            {label}
            <span className={`rounded-full px-2 py-0.5 text-xs ${tab === k ? "bg-royal-700 text-white" : "bg-slate-100 text-slate-500"}`}>{n}</span>
          </button>
        ))}
      </div>

      {!editingEvent && <div className="mb-4"><FormError message={error} /></div>}

      {tab === "posts" ? (
        <>
          <div className="mb-6 flex items-start gap-3 rounded-2xl bg-royal-50 p-4 text-sm text-royal-900">
            <Icon name="star" className="mt-0.5 h-5 w-5 shrink-0 text-gold-600" />
            <p>
              <strong>On the home page:</strong>{" "}
              {featured.length ? featured.map((p) => `“${p.title}”`).join(" and ") : "no posts yet"}. Mark a published post as
              featured to show it there (up to 3).
            </p>
          </div>

          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex gap-1 rounded-xl bg-white p-1 ring-1 ring-royal-100/80">
              {(["all", "published", "scheduled", "draft"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setParams({ status: s === "all" ? null : s })}
                  aria-pressed={status === s}
                  className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                    status === s ? "bg-royal-700 text-white" : "text-slate-600 hover:bg-royal-50"
                  }`}
                >
                  {s === "all" ? "All" : s === "draft" ? "Drafts" : newsStatusLabel[s]}
                </button>
              ))}
            </div>
            <div className="sm:ml-auto">
              <SearchInput value={query} onChange={setQuery} placeholder="Search posts" />
            </div>
          </div>

          {posts.length === 0 ? (
            <Card>
              <EmptyState icon="newspaper" title="No posts here">Write a post to share school news with families and visitors.</EmptyState>
            </Card>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {posts.map((p) => (
                <Link
                  key={p.id}
                  href={`/admin/news/${p.id}`}
                  className="group flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-royal-100/80 transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-royal-900/5"
                >
                  <div className="relative aspect-[16/9] bg-royal-50">
                    {p.coverPath?.startsWith("/") ? (
                      <Image src={p.coverPath} alt="" fill sizes="(min-width: 1280px) 30vw, (min-width: 768px) 45vw, 100vw" className="object-cover" />
                    ) : (
                      <span className="flex h-full items-center justify-center text-royal-300">
                        <Icon name="image" className="h-10 w-10" />
                      </span>
                    )}
                    <div className="absolute left-3 top-3 flex gap-1.5">
                      <Badge tone={statusTone[p.status]}>{newsStatusLabel[p.status]}</Badge>
                      {p.featured && <Badge tone="gold">Home page</Badge>}
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <p className="text-xs font-bold uppercase tracking-wider text-royal-600">{newsCategoryLabel[p.category]}</p>
                    <h2 className="mt-1.5 font-display text-lg font-semibold leading-snug text-royal-950 group-hover:text-royal-700">{p.title}</h2>
                    <p className="mt-2 line-clamp-2 text-sm text-slate-600">{p.excerpt}</p>
                    <p className="mt-auto pt-4 text-xs text-slate-500">
                      {p.author ?? "School office"} · {when(p)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </>
      ) : events.length === 0 ? (
        <Card>
          <EmptyState icon="calendar" title="No events yet">Add term dates, holidays and school events.</EmptyState>
        </Card>
      ) : (
        <Card padded={false}>
          <p className="border-b border-royal-50 px-5 py-3 text-sm text-slate-500">
            The school calendar, by date. Events marked “On website” appear under “Term events” on the public News page.
          </p>
          <ul className="divide-y divide-royal-50">
            {events.map((e) => (
              <li key={e.id} className="flex items-center gap-4 px-5 py-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-royal-700 text-gold-400">
                  <Icon name="calendar" className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-xs font-semibold text-royal-600">
                    {eventDates(e)}
                    <Badge tone="slate">{calendarKindLabel[e.kind]}</Badge>
                    {e.isPublic && <Badge tone="green">On website</Badge>}
                  </p>
                  <p className="font-semibold text-royal-950">{e.title}</p>
                  {e.description && <p className="truncate text-sm text-slate-500">{e.description}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => openEvent(e)}
                  aria-label={`Edit ${e.title}`}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-royal-50 hover:text-royal-800"
                >
                  <Icon name="edit" className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => {
                    if (window.confirm(`Remove "${e.title}" from the calendar?`)) run(() => newsService.removeEvent(e.id), { success: "Event removed" });
                  }}
                  aria-label={`Remove ${e.title}`}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
                >
                  <Icon name="trash" className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Drawer
        open={editingEvent !== null}
        onClose={() => setEditingEvent(null)}
        title={ev ? "Edit event" : "Add event"}
        description="Added to the school calendar."
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditingEvent(null)}>
              Cancel
            </Button>
            <Button type="submit" form="term-event" disabled={pending}>
              {pending ? "Saving…" : "Save event"}
            </Button>
          </>
        }
      >
        {editingEvent !== null && (
          <form
            id="term-event"
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              saveEvent(e.currentTarget);
            }}
          >
            <Field label="Title" hint={fieldErrors.title}>
              <input name="title" required maxLength={200} defaultValue={ev?.title} className={inputCls} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Date" hint={fieldErrors.date}>
                <input type="date" name="date" required defaultValue={ev?.date} className={inputCls} />
              </Field>
              <Field label="End date (optional)" hint={fieldErrors.endDate ?? "For events over several days."}>
                <input type="date" name="endDate" defaultValue={ev?.endDate ?? ""} className={inputCls} />
              </Field>
            </div>
            <Field label="Kind">
              <select name="kind" defaultValue={ev?.kind ?? "event"} className={inputCls}>
                {KINDS.map((k) => (
                  <option key={k} value={k}>
                    {calendarKindLabel[k]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Short description">
              <textarea name="description" rows={3} maxLength={1000} defaultValue={ev?.description ?? ""} className={inputCls} />
            </Field>
            <label className="flex cursor-pointer items-center gap-3 text-sm text-slate-700">
              <input type="checkbox" name="isPublic" defaultChecked={ev?.isPublic ?? true} className="h-4 w-4 accent-royal-700" />
              Show on the public website
            </label>
            <FormError message={error} />
          </form>
        )}
      </Drawer>

      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
