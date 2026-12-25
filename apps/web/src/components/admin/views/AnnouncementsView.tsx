"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import Drawer from "@/components/admin/Drawer";
import FormError from "@/components/admin/FormError";
import Toast from "@/components/admin/Toast";
import { Badge, Button, Card, EmptyState, Field, inputCls, PageHeader } from "@/components/admin/ui";
import { useApiAction } from "@/components/admin/useApiAction";
import Icon from "@/components/ui/Icon";
import { announcementsService } from "@/services";
import type { AnnouncementRow, Audience } from "@/types/api";
import { audienceLabel, formatDay } from "@/utils/labels";

const AUDIENCES: Audience[] = ["everyone", "parents", "staff", "jhs"];
const audienceTone = { everyone: "royal", parents: "gold", staff: "slate", jhs: "green" } as const;
const FILTERS = [
  { value: "all", label: "All" },
  { value: "published", label: "Published" },
  { value: "draft", label: "Drafts" },
] as const;

export default function AnnouncementsView({ items, status }: { items: AnnouncementRow[]; status: "all" | "published" | "draft" }) {
  const router = useRouter();
  const pathname = usePathname();
  const [editing, setEditing] = useState<AnnouncementRow | "new" | null>(null);
  const { run, pending, error, fieldErrors, toast, setToast, clearError } = useApiAction();

  const draft = editing && editing !== "new" ? editing : null;

  function open(next: AnnouncementRow | "new" | null) {
    clearError();
    setEditing(next);
  }

  async function save(form: HTMLFormElement, publish: boolean) {
    const data = new FormData(form);
    const fields = {
      title: String(data.get("title") ?? "").trim(),
      body: String(data.get("body") ?? "").trim(),
      audience: data.get("audience") as Audience,
      pinned: data.get("pinned") === "on",
    };
    const done = await run(
      async () => {
        if (!draft) return announcementsService.create({ ...fields, publish });
        await announcementsService.update(draft.id, fields);
        if (publish && !draft.publishedAt) return announcementsService.publish(draft.id);
        if (!publish && draft.publishedAt) return announcementsService.unpublish(draft.id);
        return true;
      },
      { success: publish ? "Announcement published" : "Draft saved" },
    );
    if (done) setEditing(null);
  }

  return (
    <>
      <PageHeader
        title="Announcements"
        description="Notices sent to parents, staff and learners through the portal. They are not shown on the public website; use Website news for that."
        actions={
          <Button icon="plus" onClick={() => open("new")}>
            New announcement
          </Button>
        }
      />

      <div className="mb-5 flex gap-1 rounded-xl bg-white p-1 ring-1 ring-royal-100/80 sm:w-fit">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => router.replace(f.value === "all" ? pathname : `${pathname}?status=${f.value}`)}
            aria-pressed={status === f.value}
            className={`flex-1 rounded-lg px-4 py-1.5 text-sm font-semibold transition ${
              status === f.value ? "bg-royal-700 text-white" : "text-slate-600 hover:bg-royal-50"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {!editing && <div className="mb-4"><FormError message={error} /></div>}

      {items.length === 0 ? (
        <Card>
          <EmptyState icon="megaphone" title="No announcements">Create one to let families and staff know what is happening.</EmptyState>
        </Card>
      ) : (
        <div className="space-y-4">
          {items.map((a) => (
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
                    <Badge tone={audienceTone[a.audience]}>{audienceLabel[a.audience]}</Badge>
                    {!a.publishedAt && <Badge tone="gold">Draft</Badge>}
                  </div>
                  <h2 className="mt-2 text-lg font-bold text-royal-950">{a.title}</h2>
                  <p className="mt-1 whitespace-pre-line leading-relaxed text-slate-600">{a.body}</p>
                  <p className="mt-3 text-xs text-slate-500">
                    {a.author ?? "School office"} · {a.publishedAt ? `Published ${formatDay(a.publishedAt)}` : "Not published"}
                  </p>
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() =>
                      a.publishedAt
                        ? run(() => announcementsService.unpublish(a.id), { success: "Announcement unpublished" })
                        : run(() => announcementsService.publish(a.id), { success: "Announcement published" })
                    }
                    aria-label={a.publishedAt ? `Unpublish ${a.title}` : `Publish ${a.title}`}
                    title={a.publishedAt ? "Unpublish" : "Publish"}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-royal-50 hover:text-royal-800 disabled:opacity-50"
                  >
                    <Icon name={a.publishedAt ? "eye-off" : "megaphone"} className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => open(a)}
                    aria-label={`Edit ${a.title}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-royal-50 hover:text-royal-800"
                  >
                    <Icon name="edit" className="h-4 w-4" />
                  </button>
                  {!a.publishedAt && (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => {
                        if (window.confirm(`Delete the draft "${a.title}"?`)) run(() => announcementsService.remove(a.id), { success: "Draft deleted" });
                      }}
                      aria-label={`Delete ${a.title}`}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
                    >
                      <Icon name="trash" className="h-4 w-4" />
                    </button>
                  )}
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
            <Button variant="outline" type="submit" form="announcement" name="intent" value="draft" disabled={pending}>
              {draft?.publishedAt ? "Save as draft" : "Save draft"}
            </Button>
            <Button type="submit" form="announcement" name="intent" value="publish" icon="megaphone" disabled={pending}>
              {pending ? "Saving…" : draft?.publishedAt ? "Save" : "Publish"}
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
            <Field label="Title" hint={fieldErrors.title}>
              <input name="title" required maxLength={200} defaultValue={draft?.title} className={inputCls} />
            </Field>
            <Field label="Message" hint={fieldErrors.body}>
              <textarea name="body" required maxLength={5000} rows={7} defaultValue={draft?.body} className={inputCls} />
            </Field>
            <Field label="Who should see this?">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {AUDIENCES.map((aud) => (
                  <label
                    key={aud}
                    className="flex cursor-pointer items-center justify-center rounded-xl py-2.5 text-sm font-semibold text-slate-600 ring-1 ring-royal-100 has-[:checked]:bg-royal-50 has-[:checked]:text-royal-900 has-[:checked]:ring-royal-500"
                  >
                    <input type="radio" name="audience" value={aud} defaultChecked={(draft?.audience ?? "everyone") === aud} className="sr-only" />
                    {audienceLabel[aud]}
                  </label>
                ))}
              </div>
            </Field>
            <label className="flex cursor-pointer items-center gap-3 text-sm text-slate-700">
              <input type="checkbox" name="pinned" defaultChecked={draft?.pinned} className="h-4 w-4 accent-royal-700" />
              Pin to the top of the list
            </label>
            <FormError message={error} />
          </form>
        )}
      </Drawer>

      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
