"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import Drawer from "@/components/admin/Drawer";
import FormError from "@/components/admin/FormError";
import Toast from "@/components/admin/Toast";
import { Avatar, Badge, Button, Card, EmptyState, Field, inputCls, PageHeader, SearchInput, Select, type BadgeTone } from "@/components/admin/ui";
import { useApiAction } from "@/components/admin/useApiAction";
import { lessonPlansService } from "@/services";
import type { LessonPlanItem, LessonPlanList, LessonPlanStatus, ReferenceData } from "@/types/api";
import { formatDay, lessonPlanStatusLabel, staffName } from "@/utils/labels";

export type ReviewTab = "waiting" | "approved" | "returned" | "all";

const tone: Record<LessonPlanStatus, BadgeTone> = { draft: "slate", submitted: "royal", approved: "green", returned: "red" };
const TABS: { key: ReviewTab; label: string }[] = [
  { key: "waiting", label: "Waiting" },
  { key: "approved", label: "Approved" },
  { key: "returned", label: "Returned" },
  { key: "all", label: "All" },
];
const statusText = (s: LessonPlanStatus) => (s === "submitted" ? "Waiting" : lessonPlanStatusLabel[s]);

export default function LessonPlanReviewView({
  tab,
  teacherId,
  plans,
  teachers,
}: {
  tab: ReviewTab;
  teacherId: string;
  plans: LessonPlanList;
  teachers: ReferenceData["staff"];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { run, pending, error, clearError, toast, setToast } = useApiAction();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<LessonPlanItem | null>(null);
  const [feedback, setFeedback] = useState("");

  const counts: Record<ReviewTab, number> = {
    waiting: plans.counts.submitted ?? 0,
    approved: plans.counts.approved ?? 0,
    returned: plans.counts.returned ?? 0,
    all: (plans.counts.submitted ?? 0) + (plans.counts.approved ?? 0) + (plans.counts.returned ?? 0),
  };
  const q = query.trim().toLowerCase();
  const list = plans.items
    .filter((p) => !q || `${p.topic} ${p.teacher} ${p.className} ${p.subject}`.toLowerCase().includes(q))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  /** Tab and teacher live in the URL, so the page loads that list from the API. */
  function select(next: { tab?: string; teacher?: string }) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v && v !== "all") params.set(k, v);
      else params.delete(k);
    }
    router.replace(`${pathname}?${params}`, { scroll: false });
  }

  function show(p: LessonPlanItem | null) {
    clearError();
    setOpen(p);
    setFeedback(p?.feedback ?? "");
  }

  async function decide(status: "approved" | "returned") {
    if (!open) return;
    const done =
      status === "approved"
        ? await run(() => lessonPlansService.approve(open.id, feedback.trim() || null), { success: "Plan approved; the teacher has been told" })
        : await run(() => lessonPlansService.return(open.id, feedback.trim()), { success: "Plan returned with your comments" });
    if (done) setOpen(null);
  }

  return (
    <>
      <PageHeader
        title="Lesson plans"
        description="Teachers submit a plan for each week. Approve it, or return it with comments for the teacher to fix."
      />

      <Card padded={false}>
        <div className="flex flex-col gap-3 border-b border-royal-50 p-4 lg:flex-row lg:items-center">
          <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => select({ tab: t.key === "waiting" ? undefined : t.key })}
                aria-pressed={tab === t.key}
                className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                  tab === t.key ? "bg-white text-royal-900 shadow-sm" : "text-slate-500 hover:text-royal-900"
                }`}
              >
                {t.label} <span className="tabular-nums text-slate-400">{counts[t.key]}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row lg:ml-auto">
            <Select
              label="Teacher"
              value={teacherId}
              onChange={(v) => select({ teacher: v })}
              options={[{ value: "all", label: "All teachers" }, ...teachers.map((t) => ({ value: t.id, label: staffName(t) }))]}
            />
            <SearchInput value={query} onChange={setQuery} placeholder="Search topic or class" />
          </div>
        </div>

        {list.length === 0 ? (
          <EmptyState icon="book" title={tab === "waiting" ? "Nothing waiting for review" : "No plans found"}>
            {tab === "waiting" ? "New plans appear here when teachers submit them." : "Try another filter."}
          </EmptyState>
        ) : (
          <ul className="divide-y divide-royal-50">
            {list.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => show(p)} className="flex w-full items-center gap-4 px-5 py-4 text-left hover:bg-slate-50">
                  <Avatar name={p.teacher} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-royal-950">{p.topic}</span>
                    <span className="block truncate text-sm text-slate-500">
                      {p.teacher} · {p.className} {p.subject} · week {p.week}
                    </span>
                  </span>
                  <span className="hidden text-xs text-slate-500 sm:block">{formatDay(p.submittedAt ?? p.updatedAt, { day: "numeric", month: "short" })}</span>
                  <Badge tone={tone[p.status]}>{statusText(p.status)}</Badge>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Drawer
        open={open !== null}
        onClose={() => show(null)}
        size="lg"
        title={open?.topic ?? ""}
        description={open ? `${open.teacher} · ${open.className} ${open.subject} · week ${open.week}` : ""}
        footer={
          open?.status === "submitted" ? (
            <>
              <Button
                variant="danger"
                onClick={() => decide("returned")}
                disabled={!feedback.trim() || pending}
                title={feedback.trim() ? undefined : "Add a comment first"}
              >
                Return to teacher
              </Button>
              <Button icon="check" onClick={() => decide("approved")} disabled={pending}>
                {pending ? "Saving…" : "Approve"}
              </Button>
            </>
          ) : (
            <Button variant="ghost" onClick={() => show(null)}>
              Close
            </Button>
          )
        }
      >
        {open && (
          <div className="space-y-6">
            <Badge tone={tone[open.status]}>{open.status === "submitted" ? "Waiting for review" : lessonPlanStatusLabel[open.status]}</Badge>
            {(
              [
                ["Learning objectives", open.objectives],
                ["Teaching and learning activities", open.activities],
                ["Resources", open.resources],
                ["Assessment", open.assessment],
              ] as const
            ).map(([label, text]) => (
              <section key={label}>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">{label}</h3>
                <p className="mt-1 whitespace-pre-line text-royal-950">{text || "–"}</p>
              </section>
            ))}
            {open.status === "submitted" ? (
              <Field label="Comments for the teacher" hint="Needed when returning a plan; optional when approving.">
                <textarea rows={3} className={inputCls} value={feedback} onChange={(e) => setFeedback(e.target.value)} />
              </Field>
            ) : (
              open.feedback && (
                <section className="rounded-xl bg-slate-50 p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Comments</h3>
                  <p className="mt-1 text-royal-950">{open.feedback}</p>
                  {open.reviewedAt && <p className="mt-2 text-xs text-slate-500">Reviewed {formatDay(open.reviewedAt)}</p>}
                </section>
              )
            )}
            <FormError message={error} />
          </div>
        )}
      </Drawer>

      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
