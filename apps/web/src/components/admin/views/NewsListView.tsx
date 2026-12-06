"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import Drawer from "@/components/admin/Drawer";
import Toast from "@/components/admin/Toast";
import { Badge, Button, ButtonLinkSmall, Card, EmptyState, Field, inputCls, PageHeader, SearchInput, type BadgeTone } from "@/components/admin/ui";
import Icon from "@/components/ui/Icon";
import type { NewsStatus, TermEvent } from "@/types/admin";
import { formatDate } from "@/utils/admin-data";
import { newsPosts, termEvents as initialEvents } from "@/utils/news-data";

const statusTone: Record<NewsStatus, BadgeTone> = { Published: "green", Scheduled: "royal", Draft: "gold" };

function when(p: (typeof newsPosts)[number]) {
  if (p.status === "Published" && p.publishAt) return `Published ${formatDate(p.publishAt)}`;
  if (p.status === "Scheduled" && p.publishAt)
    return `Goes live ${new Date(p.publishAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}`;
  return `Edited ${formatDate(p.updatedAt)}`;
}

export default function NewsListView() {
  const [tab, setTab] = useState<"posts" | "events">("posts");
  const [status, setStatus] = useState<"All" | NewsStatus>("All");
  const [query, setQuery] = useState("");
  const [events, setEvents] = useState<TermEvent[]>(initialEvents);
  const [editingEvent, setEditingEvent] = useState<TermEvent | "new" | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const q = query.trim().toLowerCase();
  const posts = newsPosts.filter(
    (p) => (status === "All" || p.status === status) && (!q || `${p.title} ${p.excerpt}`.toLowerCase().includes(q)),
  );
  const featured = newsPosts.filter((p) => p.featured && p.status === "Published");
  const ev = editingEvent && editingEvent !== "new" ? editingEvent : null;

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
              <Button icon="plus" onClick={() => setEditingEvent("new")}>
                Add event
              </Button>
            )}
          </>
        }
      />

      <div className="mb-6 flex gap-1 border-b border-royal-100">
        {(
          [
            ["posts", "News posts", newsPosts.length],
            ["events", "Term events", events.length],
          ] as const
        ).map(([k, label, n]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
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
              {(["All", "Published", "Scheduled", "Draft"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatus(s)}
                  aria-pressed={status === s}
                  className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                    status === s ? "bg-royal-700 text-white" : "text-slate-600 hover:bg-royal-50"
                  }`}
                >
                  {s === "Draft" ? "Drafts" : s}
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
                    {p.cover ? (
                      <Image src={p.cover} alt="" fill sizes="(min-width: 1280px) 30vw, (min-width: 768px) 45vw, 100vw" className="object-cover" />
                    ) : (
                      <span className="flex h-full items-center justify-center text-royal-300">
                        <Icon name="image" className="h-10 w-10" />
                      </span>
                    )}
                    <div className="absolute left-3 top-3 flex gap-1.5">
                      <Badge tone={statusTone[p.status]}>{p.status}</Badge>
                      {p.featured && <Badge tone="gold">Home page</Badge>}
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <p className="text-xs font-bold uppercase tracking-wider text-royal-600">{p.category}</p>
                    <h2 className="mt-1.5 font-display text-lg font-semibold leading-snug text-royal-950 group-hover:text-royal-700">{p.title}</h2>
                    <p className="mt-2 line-clamp-2 text-sm text-slate-600">{p.excerpt}</p>
                    <p className="mt-auto pt-4 text-xs text-slate-500">
                      {p.author} · {when(p)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </>
      ) : (
        <Card padded={false}>
          <p className="border-b border-royal-50 px-5 py-3 text-sm text-slate-500">
            These appear under “Term events” on the public News page, in this order.
          </p>
          <ul className="divide-y divide-royal-50">
            {events.map((e) => (
              <li key={e.id} className="flex items-center gap-4 px-5 py-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-royal-700 text-gold-400">
                  <Icon name="calendar" className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-royal-600">{e.date}</p>
                  <p className="font-semibold text-royal-950">{e.title}</p>
                  <p className="truncate text-sm text-slate-500">{e.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingEvent(e)}
                  aria-label={`Edit ${e.title}`}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-royal-50 hover:text-royal-800"
                >
                  <Icon name="edit" className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEvents((prev) => prev.filter((x) => x.id !== e.id));
                    setToast("Event removed (preview only)");
                  }}
                  aria-label={`Remove ${e.title}`}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-700"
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
        description="Shown on the public News page."
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditingEvent(null)}>
              Cancel
            </Button>
            <Button type="submit" form="term-event">
              Save event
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
              const d = new FormData(e.currentTarget);
              const next: TermEvent = {
                id: ev?.id ?? `ev${Date.now()}`,
                date: String(d.get("date")),
                title: String(d.get("title")),
                description: String(d.get("description")),
              };
              setEvents((prev) => (ev ? prev.map((x) => (x.id === ev.id ? next : x)) : [...prev, next]));
              setEditingEvent(null);
              setToast("Event saved (preview only)");
            }}
          >
            <Field label="Title">
              <input name="title" required defaultValue={ev?.title} className={inputCls} />
            </Field>
            <Field label="Date or date range" hint="As it should read on the website, e.g. “14 – 17 Dec”.">
              <input name="date" required defaultValue={ev?.date} className={inputCls} />
            </Field>
            <Field label="Short description">
              <textarea name="description" rows={3} defaultValue={ev?.description} className={inputCls} />
            </Field>
          </form>
        )}
      </Drawer>

      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
