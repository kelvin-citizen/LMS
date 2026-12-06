"use client";

import { useState } from "react";
import Drawer from "@/components/admin/Drawer";
import Toast from "@/components/admin/Toast";
import { Badge, Button, Card, EmptyState, Field, inputCls, PageHeader } from "@/components/admin/ui";
import Icon from "@/components/ui/Icon";
import type { Announcement, Audience } from "@/types/admin";
import { announcements as initial, formatDate } from "@/utils/admin-data";

const AUDIENCES: Audience[] = ["Everyone", "Parents", "Staff", "JHS"];
const audienceTone = { Everyone: "royal", Parents: "gold", Staff: "slate", JHS: "green" } as const;

export default function AnnouncementsView() {
  const [items, setItems] = useState<Announcement[]>(initial);
  const [filter, setFilter] = useState<"All" | "Published" | "Drafts">("All");
  const [editing, setEditing] = useState<Announcement | "new" | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const list = items
    .filter((a) => filter === "All" || (filter === "Published" ? a.publishedAt : !a.publishedAt))
    .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned));

  const draft = editing && editing !== "new" ? editing : null;

  function save(form: HTMLFormElement, publish: boolean) {
    const data = new FormData(form);
    const next: Announcement = {
      id: draft?.id ?? `a${Date.now()}`,
      title: String(data.get("title")),
      body: String(data.get("body")),
      audience: data.get("audience") as Audience,
      pinned: data.get("pinned") === "on",
      author: draft?.author ?? "Mr. Isaac Annan",
      publishedAt: publish ? new Date().toISOString() : undefined,
    };
    setItems((prev) => (draft ? prev.map((a) => (a.id === draft.id ? next : a)) : [next, ...prev]));
    setEditing(null);
    setToast(publish ? "Announcement published (preview only)" : "Draft saved (preview only)");
  }

  return (
    <>
      <PageHeader
        title="Announcements"
        description="Notices sent to parents, staff and learners through the portal. They are not shown on the public website; use Website news for that."
        actions={
          <Button icon="plus" onClick={() => setEditing("new")}>
            New announcement
          </Button>
        }
      />

      <div className="mb-5 flex gap-1 rounded-xl bg-white p-1 ring-1 ring-royal-100/80 sm:w-fit">
        {(["All", "Published", "Drafts"] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            aria-pressed={filter === f}
            className={`flex-1 rounded-lg px-4 py-1.5 text-sm font-semibold transition ${
              filter === f ? "bg-royal-700 text-white" : "text-slate-600 hover:bg-royal-50"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <Card>
          <EmptyState icon="megaphone" title="No announcements">Create one to let families and staff know what is happening.</EmptyState>
        </Card>
      ) : (
        <div className="space-y-4">
          {list.map((a) => (
            <article key={a.id} className="rounded-2xl bg-white p-5 ring-1 ring-royal-100/80">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {a.pinned && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-gold-600">
                        <Icon name="star" className="h-3.5 w-3.5" />
                        Pinned
                      </span>
                    )}
                    <Badge tone={audienceTone[a.audience]}>{a.audience}</Badge>
                    {!a.publishedAt && <Badge tone="gold">Draft</Badge>}
                  </div>
                  <h2 className="mt-2 text-lg font-bold text-royal-950">{a.title}</h2>
                  <p className="mt-1 leading-relaxed text-slate-600">{a.body}</p>
                  <p className="mt-3 text-xs text-slate-500">
                    {a.author} · {a.publishedAt ? `Published ${formatDate(a.publishedAt)}` : "Not published"}
                  </p>
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setEditing(a)}
                    aria-label={`Edit ${a.title}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-royal-50 hover:text-royal-800"
                  >
                    <Icon name="edit" className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setItems((prev) => prev.filter((x) => x.id !== a.id));
                      setToast("Announcement removed (preview only)");
                    }}
                    aria-label={`Delete ${a.title}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Icon name="trash" className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Drawer
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={draft ? "Edit announcement" : "New announcement"}
        footer={
          <>
            <Button variant="outline" type="submit" form="announcement" name="intent" value="draft">
              Save draft
            </Button>
            <Button type="submit" form="announcement" name="intent" value="publish" icon="megaphone">
              Publish
            </Button>
          </>
        }
      >
        {editing !== null && (
          <form
            id="announcement"
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
              save(e.currentTarget, submitter?.value !== "draft");
            }}
          >
            <Field label="Title">
              <input name="title" required defaultValue={draft?.title} className={inputCls} />
            </Field>
            <Field label="Message">
              <textarea name="body" required rows={7} defaultValue={draft?.body} className={inputCls} />
            </Field>
            <Field label="Who should see this?">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {AUDIENCES.map((aud) => (
                  <label
                    key={aud}
                    className="flex cursor-pointer items-center justify-center rounded-xl py-2.5 text-sm font-semibold text-slate-600 ring-1 ring-royal-100 has-[:checked]:bg-royal-50 has-[:checked]:text-royal-900 has-[:checked]:ring-royal-500"
                  >
                    <input
                      type="radio"
                      name="audience"
                      value={aud}
                      defaultChecked={(draft?.audience ?? "Everyone") === aud}
                      className="sr-only"
                    />
                    {aud}
                  </label>
                ))}
              </div>
            </Field>
            <label className="flex cursor-pointer items-center gap-3 text-sm text-slate-700">
              <input type="checkbox" name="pinned" defaultChecked={draft?.pinned} className="h-4 w-4 accent-royal-700" />
              Pin to the top of the list
            </label>
          </form>
        )}
      </Drawer>

      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
