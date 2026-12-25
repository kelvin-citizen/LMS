"use client";

import Link from "next/link";
import { useState } from "react";
import { KindIcon } from "@/components/admin/assessment-ui";
import { CountdownChip, useNow } from "@/components/admin/Countdown";
import { Badge, Card, EmptyState, PageHeader } from "@/components/admin/ui";
import type { Assessment, Submission } from "@/types/admin";
import { formatDate } from "@/utils/admin-data";
import { assessmentStatus, bucketFor, type Bucket } from "@/utils/learning-data";
import { subjectName } from "@/utils/student-data";

export default function StudentAssessmentsView({ base, work }: { base: number; work: { assessment: Assessment; submission: Submission }[] }) {
  const now = useNow(base);
  const [tab, setTab] = useState<Bucket>("To do");

  const withBucket = work.map((w) => ({ ...w, bucket: bucketFor(w.assessment, w.submission, now) }));
  const list = withBucket
    .filter((w) => w.bucket === tab)
    .sort((x, y) =>
      tab === "Done" || tab === "Missed"
        ? y.assessment.closesAt.localeCompare(x.assessment.closesAt)
        : (tab === "Coming up" ? x.assessment.opensAt : x.assessment.closesAt).localeCompare(tab === "Coming up" ? y.assessment.opensAt : y.assessment.closesAt),
    );

  return (
    <>
      <PageHeader title="Assignments & tests" description="Work set by your teachers. Hand it in before the timer runs out." />

      <div className="mb-5 flex gap-1 overflow-x-auto rounded-xl bg-white p-1 ring-1 ring-royal-100/80 sm:w-fit">
        {(["To do", "Coming up", "Done", "Missed"] as const).map((t) => {
          const n = withBucket.filter((w) => w.bucket === t).length;
          return (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              aria-pressed={tab === t}
              className={`flex shrink-0 items-center gap-2 rounded-lg px-4 py-1.5 text-sm font-semibold transition ${
                tab === t ? "bg-royal-700 text-white" : "text-slate-600 hover:bg-royal-50"
              }`}
            >
              {t}
              <span className={`rounded-full px-1.5 text-xs ${tab === t ? "bg-white/20" : "bg-slate-100 text-slate-500"}`}>{n}</span>
            </button>
          );
        })}
      </div>

      {list.length === 0 ? (
        <Card>
          <EmptyState icon="check" title={tab === "To do" ? "You're all caught up" : "Nothing here"}>
            {tab === "To do" ? "New work from your teachers will appear here." : undefined}
          </EmptyState>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {list.map(({ assessment: a, submission: s }) => {
            const status = assessmentStatus(a, now);
            const lateAllowed = status === "Closed" && a.kind === "Assignment" && a.allowLate;
            return (
              <Link
                key={a.id}
                href={`/student/assessments/${a.id}`}
                className="group flex flex-col rounded-2xl bg-white p-5 ring-1 ring-royal-100/80 transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-royal-900/5"
              >
                <div className="flex items-start gap-4">
                  <KindIcon kind={a.kind} />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold uppercase tracking-wider text-royal-600">
                      {subjectName(a.subjectId)} · {a.kind}
                    </p>
                    <h2 className="mt-1 font-semibold text-royal-950 group-hover:text-royal-700">{a.title}</h2>
                    <p className="mt-0.5 text-sm text-slate-500">
                      {a.totalMarks} marks{a.durationMinutes ? ` · ${a.durationMinutes} minutes` : ""}
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-royal-50 pt-4">
                  {tab === "To do" && !lateAllowed && <CountdownChip target={a.closesAt} now={now} label="Closes in" endedLabel="Closed" />}
                  {lateAllowed && <Badge tone="gold">Overdue · late work accepted</Badge>}
                  {tab === "Coming up" && <CountdownChip target={a.opensAt} now={now} label="Opens in" endedLabel="Open now" />}
                  {tab === "Done" &&
                    (s.returned && s.score !== undefined ? (
                      <Badge tone="green">
                        Marked · {s.score}/{a.totalMarks}
                      </Badge>
                    ) : (
                      <Badge tone="royal">{s.state === "Late" ? "Handed in late" : "Handed in"} · waiting for marks</Badge>
                    ))}
                  {tab === "Missed" && <Badge tone="red">Missed · closed {formatDate(a.closesAt, { day: "numeric", month: "short" })}</Badge>}
                  <span className="ml-auto text-sm font-semibold text-royal-600 group-hover:text-royal-800">
                    {tab === "To do" ? (a.kind === "Test" ? (s.state === "In progress" ? "Continue" : "Start") : "Open") : "View"} →
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
