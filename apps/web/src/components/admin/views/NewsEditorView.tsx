"use client";

import Image from "next/image";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import FormError from "@/components/admin/FormError";
import Toast from "@/components/admin/Toast";
import { Badge, Button, ButtonLinkSmall, Card, Field, inputCls, PageHeader } from "@/components/admin/ui";
import { useApiAction } from "@/components/admin/useApiAction";
import Icon from "@/components/ui/Icon";
import { newsService } from "@/services";
import type { NewsCategory, NewsPost, NewsStatus } from "@/types/api";
import { formatDay, newsCategoryLabel, newsStatusLabel } from "@/utils/labels";
import { coverOptions, slugify } from "@/utils/news-data";

const EXCERPT_MAX = 180;
const CATEGORIES: NewsCategory[] = ["school_news", "events", "achievements", "digital_skills"];
type PublishMode = "now" | "schedule" | "draft";

/** The editable fields of a post. */
type Draft = Pick<NewsPost, "title" | "slug" | "category" | "excerpt" | "body" | "coverPath" | "featured">;

const blank: Draft = { title: "", slug: "", category: "school_news", excerpt: "", body: "", coverPath: null, featured: false };

/** "2026-12-10T09:00" for a datetime-local input, in the browser's time zone. */
function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function NewsEditorView({ post, authorName }: { post?: NewsPost; authorName: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const isNew = !post;
  const [draft, setDraft] = useState<Draft>(post ?? blank);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [mode, setMode] = useState<PublishMode>(post?.status === "scheduled" ? "schedule" : post?.status === "published" ? "now" : "draft");
  const [scheduleAt, setScheduleAt] = useState(post?.status === "scheduled" ? toLocalInput(post.publishAt) : "");
  const [preview, setPreview] = useState(false);
  const { run, pending, error, fieldErrors, toast, setToast } = useApiAction();
  const status: NewsStatus = post?.status ?? "draft";

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const paragraphs = draft.body.split(/\n{2,}/).filter((p) => p.trim());
  const placeholders = (draft.title + draft.excerpt + draft.body).match(/\[[^\]]+\]/g) ?? [];
  const canPublish = draft.title.trim() && draft.excerpt.trim() && draft.body.trim() && placeholders.length === 0;

  const primaryLabel =
    mode === "draft" ? "Save draft" : mode === "schedule" ? "Schedule post" : post?.status === "published" ? "Update post" : "Publish now";

  async function submit() {
    if (mode !== "draft" && !canPublish) return;
    if (mode === "schedule" && !scheduleAt) return;
    const input = {
      title: draft.title.trim(),
      slug: draft.slug || undefined,
      category: draft.category,
      excerpt: draft.excerpt.trim(),
      body: draft.body.trim(),
      coverPath: draft.coverPath,
      featured: draft.featured,
      status: (mode === "now" ? "published" : mode === "schedule" ? "scheduled" : "draft") as NewsStatus,
      // Publishing now keeps the original date of an already-published post (the API fills it in).
      ...(mode === "schedule" ? { publishAt: new Date(scheduleAt).toISOString() } : mode === "draft" ? { publishAt: null } : {}),
    };
    const success =
      mode === "draft"
        ? "Draft saved"
        : mode === "schedule"
          ? `Scheduled for ${new Date(scheduleAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}`
          : post?.status === "published"
            ? "Post updated"
            : "Post published";
    if (post) {
      await run(() => newsService.update(post.id, input), { success });
    } else {
      const created = await run(() => newsService.create(input), { success, refresh: false });
      if (created) router.replace(`/admin/news/${created.id}`);
    }
  }

  async function remove() {
    if (!post || !window.confirm(`Delete "${post.title}"? This cannot be undone.`)) return;
    const done = await run(async () => {
      await newsService.remove(post.id);
      return true;
    }, { refresh: false });
    if (done) {
      void queryClient.invalidateQueries({ queryKey: ["admin"] });
      router.push("/admin/news");
    }
  }

  return (
    <>
      <PageHeader
        title={isNew ? "New post" : "Edit post"}
        back={{ href: "/admin/news", label: "Website news" }}
        actions={
          <>
            {post?.status === "published" && (
              <ButtonLinkSmall href={`/news/${post.slug}`} variant="outline" icon="external">
                View on website
              </ButtonLinkSmall>
            )}
            <Button variant="outline" icon={preview ? "edit" : "eye"} onClick={() => setPreview(!preview)}>
              {preview ? "Back to editing" : "Preview"}
            </Button>
            <Button
              icon={mode === "draft" ? "check" : "megaphone"}
              onClick={submit}
              disabled={pending || (mode !== "draft" && !canPublish) || (mode === "schedule" && !scheduleAt)}
            >
              {pending ? "Saving…" : primaryLabel}
            </Button>
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          {preview ? (
            <Card padded={false} className="overflow-hidden">
              <p className="flex items-center gap-2 border-b border-royal-50 bg-slate-50 px-5 py-2.5 text-xs font-semibold text-slate-500">
                <Icon name="eye" className="h-4 w-4" />
                How the post will look on the website
              </p>
              {draft.coverPath?.startsWith("/") && (
                <div className="relative aspect-[2/1]">
                  <Image src={draft.coverPath} alt="" fill sizes="(min-width: 1280px) 60vw, 100vw" className="object-cover" />
                </div>
              )}
              <article className="mx-auto max-w-2xl px-6 py-10">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-royal-600">{newsCategoryLabel[draft.category]}</p>
                <h1 className="mt-3 font-display text-4xl font-semibold leading-tight text-royal-900">
                  {draft.title || <span className="text-slate-300">Untitled post</span>}
                </h1>
                <p className="mt-3 text-sm text-slate-500">
                  {authorName} · {formatDay(mode === "schedule" && scheduleAt ? new Date(scheduleAt).toISOString() : (post?.publishAt ?? new Date().toISOString()))}
                </p>
                <p className="mt-6 text-lg leading-relaxed text-slate-700">{draft.excerpt}</p>
                <div className="mt-6 space-y-4 leading-relaxed text-slate-700">
                  {paragraphs.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
              </article>
            </Card>
          ) : (
            <>
              <Card>
                <div className="space-y-5">
                  <div>
                    <label htmlFor="post-title" className="sr-only">
                      Title
                    </label>
                    <input
                      id="post-title"
                      value={draft.title}
                      onChange={(e) => {
                        set("title", e.target.value);
                        if (!slugTouched) set("slug", slugify(e.target.value));
                      }}
                      placeholder="Post title"
                      className="w-full border-0 bg-transparent p-0 font-display text-3xl font-semibold text-royal-950 outline-none placeholder:text-slate-300"
                    />
                    <div className="mt-2 flex items-center gap-1 text-sm text-slate-500">
                      <span className="shrink-0">childtimeprep.edu.gh/news/</span>
                      <input
                        value={draft.slug}
                        onChange={(e) => {
                          setSlugTouched(true);
                          set("slug", slugify(e.target.value));
                        }}
                        aria-label="Web address"
                        placeholder="post-address"
                        className="min-w-0 flex-1 rounded-md bg-slate-50 px-2 py-1 font-medium text-royal-800 outline-none focus:ring-2 focus:ring-royal-100"
                      />
                    </div>
                  </div>

                  <Field label="Summary" hint={fieldErrors.excerpt ?? `Shown on news cards and the home page. ${draft.excerpt.length}/${EXCERPT_MAX} characters.`}>
                    <textarea
                      rows={2}
                      maxLength={EXCERPT_MAX}
                      value={draft.excerpt}
                      onChange={(e) => set("excerpt", e.target.value)}
                      className={inputCls}
                      placeholder="One or two sentences about the story."
                    />
                  </Field>

                  <Field label="Story" hint="Leave a blank line between paragraphs. Avoid children's full names or personal details without parental consent.">
                    <textarea
                      rows={14}
                      value={draft.body}
                      onChange={(e) => set("body", e.target.value)}
                      className={`${inputCls} leading-relaxed`}
                      placeholder="Write the story here…"
                    />
                  </Field>
                </div>
              </Card>

              <Card title="Cover photo" action={draft.coverPath && <Button variant="ghost" onClick={() => set("coverPath", null)}>Remove</Button>}>
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                  {coverOptions.map((c) => {
                    const on = draft.coverPath === c.src;
                    return (
                      <button
                        key={c.src}
                        type="button"
                        onClick={() => set("coverPath", c.src)}
                        aria-pressed={on}
                        aria-label={c.label}
                        title={c.label}
                        className={`relative aspect-square overflow-hidden rounded-xl ring-2 transition ${
                          on ? "ring-royal-600" : "ring-transparent hover:ring-royal-200"
                        }`}
                      >
                        <Image src={c.src} alt="" fill sizes="120px" className="object-cover" />
                        {on && (
                          <span className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-royal-600 text-white">
                            <Icon name="check" className="h-4 w-4" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setToast("Uploading photos comes once file storage is connected")}
                    className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-royal-200 text-xs font-semibold text-royal-600 hover:bg-royal-50"
                  >
                    <Icon name="plus" className="h-5 w-5" />
                    Upload
                  </button>
                </div>
              </Card>
            </>
          )}
        </div>

        <div className="space-y-6">
          <Card title="Publishing" action={<Badge tone={status === "published" ? "green" : status === "scheduled" ? "royal" : "gold"}>{newsStatusLabel[status]}</Badge>}>
            <fieldset className="space-y-2">
              <legend className="sr-only">When to publish</legend>
              {(
                [
                  ["now", post?.status === "published" ? "Keep published" : "Publish now", "Shows on the website within a minute."],
                  ["schedule", "Schedule", "Goes live at a set date and time."],
                  ["draft", "Save as draft", "Only staff can see it."],
                ] as const
              ).map(([value, label, hint]) => (
                <label
                  key={value}
                  className="flex cursor-pointer gap-3 rounded-xl p-3 ring-1 ring-royal-100 has-[:checked]:bg-royal-50 has-[:checked]:ring-royal-500"
                >
                  <input type="radio" name="mode" checked={mode === value} onChange={() => setMode(value)} className="mt-1 accent-royal-700" />
                  <span>
                    <span className="block text-sm font-semibold text-royal-950">{label}</span>
                    <span className="block text-xs text-slate-500">{hint}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            {mode === "schedule" && (
              <div className="mt-3">
                <Field label="Publish on" hint={fieldErrors.publishAt ?? "Ghana time (GMT)."}>
                  <input type="datetime-local" value={scheduleAt} onChange={(e) => setScheduleAt(e.target.value)} className={inputCls} />
                </Field>
              </div>
            )}
            {mode !== "draft" && !canPublish && (
              <p className="mt-4 rounded-xl bg-gold-50 px-3 py-2.5 text-xs text-royal-900 ring-1 ring-gold-300">
                {placeholders.length
                  ? `Replace the bracketed placeholder text before publishing: ${placeholders.slice(0, 2).join(", ")}.`
                  : "Add a title, summary and story before publishing."}
              </p>
            )}
          </Card>

          <Card title="Details">
            <div className="space-y-5">
              <Field label="Category">
                <select value={draft.category} onChange={(e) => set("category", e.target.value as NewsCategory)} className={inputCls}>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {newsCategoryLabel[c]}
                    </option>
                  ))}
                </select>
              </Field>
              <label className="flex cursor-pointer items-start justify-between gap-4">
                <span>
                  <span className="block text-sm font-semibold text-royal-950">Feature on home page</span>
                  <span className="block text-xs text-slate-500">Shows in the News section of the home page.</span>
                </span>
                <input
                  type="checkbox"
                  checked={!!draft.featured}
                  onChange={(e) => set("featured", e.target.checked)}
                  className="mt-1 h-4 w-4 accent-royal-700"
                />
              </label>
              <p className="border-t border-royal-50 pt-4 text-xs text-slate-500">
                By {authorName}
                {post && <> · last edited {formatDay(post.updatedAt)}</>}
              </p>
            </div>
          </Card>

          <Card title="Card preview">
            <div className="overflow-hidden rounded-2xl ring-1 ring-royal-100">
              <div className="relative aspect-[16/9] bg-royal-50">
                {draft.coverPath?.startsWith("/") ? (
                  <Image src={draft.coverPath} alt="" fill sizes="360px" className="object-cover" />
                ) : (
                  <span className="flex h-full items-center justify-center text-royal-300">
                    <Icon name="image" className="h-8 w-8" />
                  </span>
                )}
              </div>
              <div className="p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-royal-600">{newsCategoryLabel[draft.category]}</p>
                <p className="mt-1 font-display text-lg font-semibold leading-snug text-royal-900">{draft.title || "Untitled post"}</p>
                <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">{draft.excerpt || "Your summary will appear here."}</p>
              </div>
            </div>
          </Card>

          {!isNew && (
            <Button
              variant="danger"
              icon="trash"
              className="w-full"
              disabled={pending}
              onClick={remove}
            >
              Delete post
            </Button>
          )}
        </div>
      </div>

      {error && (
        <div className="fixed bottom-6 left-1/2 z-[55] w-[min(32rem,90vw)] -translate-x-1/2">
          <FormError message={error} />
        </div>
      )}

      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
