"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Toast from "@/components/admin/Toast";
import { Badge, Button, Card, Field, inputCls, PageHeader } from "@/components/admin/ui";
import Icon from "@/components/ui/Icon";
import type { NewsCategory, NewsPost } from "@/types/admin";
import { formatDate } from "@/utils/admin-data";
import { coverOptions, NEWS_CATEGORIES, slugify } from "@/utils/news-data";

const EXCERPT_MAX = 180;
type PublishMode = "now" | "schedule" | "draft";

const blank: NewsPost = {
  id: "",
  title: "",
  slug: "",
  category: "School news",
  excerpt: "",
  body: "",
  status: "Draft",
  author: "Mr. Isaac Annan",
  updatedAt: new Date().toISOString(),
};

export default function NewsEditorView({ post }: { post?: NewsPost }) {
  const router = useRouter();
  const isNew = !post;
  const [draft, setDraft] = useState<NewsPost>(post ?? blank);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [mode, setMode] = useState<PublishMode>(post?.status === "Scheduled" ? "schedule" : post?.status === "Published" ? "now" : "draft");
  const [scheduleAt, setScheduleAt] = useState(post?.status === "Scheduled" ? (post.publishAt ?? "").slice(0, 16) : "");
  const [preview, setPreview] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const set = <K extends keyof NewsPost>(key: K, value: NewsPost[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const paragraphs = draft.body.split(/\n{2,}/).filter((p) => p.trim());
  const placeholders = (draft.title + draft.excerpt + draft.body).match(/\[[^\]]+\]/g) ?? [];
  const canPublish = draft.title.trim() && draft.excerpt.trim() && draft.body.trim() && placeholders.length === 0;

  const primaryLabel =
    mode === "draft" ? "Save draft" : mode === "schedule" ? "Schedule post" : post?.status === "Published" ? "Update post" : "Publish now";

  function submit() {
    if (mode !== "draft" && !canPublish) return;
    if (mode === "schedule" && !scheduleAt) return;
    setToast(
      mode === "draft"
        ? "Draft saved (preview only)"
        : mode === "schedule"
          ? `Scheduled for ${new Date(scheduleAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} (preview only)`
          : "Post published (preview only)",
    );
  }

  return (
    <>
      <PageHeader
        title={isNew ? "New post" : "Edit post"}
        back={{ href: "/admin/news", label: "Website news" }}
        actions={
          <>
            <Button variant="outline" icon={preview ? "edit" : "eye"} onClick={() => setPreview(!preview)}>
              {preview ? "Back to editing" : "Preview"}
            </Button>
            <Button
              icon={mode === "draft" ? "check" : "megaphone"}
              onClick={submit}
              disabled={(mode !== "draft" && !canPublish) || (mode === "schedule" && !scheduleAt)}
            >
              {primaryLabel}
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
              {draft.cover && (
                <div className="relative aspect-[2/1]">
                  <Image src={draft.cover} alt="" fill sizes="(min-width: 1280px) 60vw, 100vw" className="object-cover" />
                </div>
              )}
              <article className="mx-auto max-w-2xl px-6 py-10">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-royal-600">{draft.category}</p>
                <h1 className="mt-3 font-display text-4xl font-semibold leading-tight text-royal-900">
                  {draft.title || <span className="text-slate-300">Untitled post</span>}
                </h1>
                <p className="mt-3 text-sm text-slate-500">
                  {draft.author} · {formatDate(mode === "schedule" && scheduleAt ? scheduleAt : (draft.publishAt ?? new Date().toISOString()))}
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

                  <Field label="Summary" hint={`Shown on news cards and the home page. ${draft.excerpt.length}/${EXCERPT_MAX} characters.`}>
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

              <Card title="Cover photo" action={draft.cover && <Button variant="ghost" onClick={() => set("cover", undefined)}>Remove</Button>}>
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                  {coverOptions.map((c) => {
                    const on = draft.cover === c.src;
                    return (
                      <button
                        key={c.src}
                        type="button"
                        onClick={() => set("cover", c.src)}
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
                    onClick={() => setToast("Uploading photos comes once storage is connected")}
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
          <Card title="Publishing" action={<Badge tone={draft.status === "Published" ? "green" : draft.status === "Scheduled" ? "royal" : "gold"}>{draft.status}</Badge>}>
            <fieldset className="space-y-2">
              <legend className="sr-only">When to publish</legend>
              {(
                [
                  ["now", post?.status === "Published" ? "Keep published" : "Publish now", "Visible on the website straight away."],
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
                <Field label="Publish on" hint="Ghana time (GMT).">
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
                  {NEWS_CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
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
                By {draft.author}
                {!isNew && <> · last edited {formatDate(draft.updatedAt)}</>}
              </p>
            </div>
          </Card>

          <Card title="Card preview">
            <div className="overflow-hidden rounded-2xl ring-1 ring-royal-100">
              <div className="relative aspect-[16/9] bg-royal-50">
                {draft.cover ? (
                  <Image src={draft.cover} alt="" fill sizes="360px" className="object-cover" />
                ) : (
                  <span className="flex h-full items-center justify-center text-royal-300">
                    <Icon name="image" className="h-8 w-8" />
                  </span>
                )}
              </div>
              <div className="p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-royal-600">{draft.category}</p>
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
              onClick={() => {
                setToast("Post deleted (preview only)");
                setTimeout(() => router.push("/admin/news"), 900);
              }}
            >
              Delete post
            </Button>
          )}
        </div>
      </div>

      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
