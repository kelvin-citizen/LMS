"use client";

import Link from "next/link";
import { useState } from "react";
import { KindIcon, OpenSubmissionsDrawer, StatusBadge } from "@/components/admin/assessment-ui";
import { CountdownChip, useNow } from "@/components/admin/Countdown";
import Toast from "@/components/admin/Toast";
import { Button, ButtonLinkSmall, Card, EmptyState, PageHeader, Progress, Select } from "@/components/admin/ui";
import type { Assessment, AssessmentStatus } from "@/types/admin";
import { findClass, formatDate, subjects } from "@/utils/admin-data";
import { assessmentStatus, sampleAssessments, sampleSubmissions } from "@/utils/learning-data";
import { CURRENT_TEACHER_ID, myTeachingClassIds } from "@/utils/staff-data";

const TABS: AssessmentStatus[] = ["Open", "Scheduled", "Draft", "Closed"];
const tabLabel = { Open: "Open", Scheduled: "Scheduled", Draft: "Drafts", Closed: "Closed" };

export default function AssessmentsView({ base }: { base: number }) {
  const now = useNow(base);
  const [items, setItems] = useState<Assessment[]>(() => sampleAssessments(base).filter((a) => a.teacherId === CURRENT_TEACHER_ID));
  const [submissions] = useState(() => sampleSubmissions(sampleAssessments(base), base));
  const [tab, setTab] = useState<AssessmentStatus>("Open");
  const [classId, setClassId] = useState("all");
  const [opening, setOpening] = useState<Assessment | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const withStatus = items.map((a) => ({ ...a, status: assessmentStatus(a, now) }));
  const list = withStatus
    .filter((a) => a.status === tab && (classId === "all" || a.classId === classId))
    .sort((a, b) => (tab === "Closed" ? b.closesAt.localeCompare(a.closesAt) : a.closesAt.localeCompare(b.closesAt)));

  function update(id: string, patch: Partial<Assessment>, message: string) {
    setItems((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)));
    setToast(message);
  }

  return (
    <>
      <PageHeader
        title="Assignments & tests"
        description="Set work for your classes. Submissions open and close automatically, or you can open and close them yourself."
        actions={
          <>
            <ButtonLinkSmall href="/staff/assessments/new?kind=Test" variant="outline" icon="clock">
              New test
            </ButtonLinkSmall>
            <ButtonLinkSmall href="/staff/assessments/new?kind=Assignment" icon="plus">
              New assignment
            </ButtonLinkSmall>
          </>
        }
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex gap-1 overflow-x-auto rounded-xl bg-white p-1 ring-1 ring-royal-100/80">
          {TABS.map((t) => {
            const n = withStatus.filter((a) => a.status === t).length;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                aria-pressed={tab === t}
                className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                  tab === t ? "bg-royal-700 text-white" : "text-slate-600 hover:bg-royal-50"
                }`}
              >
                {tabLabel[t]}
                <span className={`rounded-full px-1.5 text-xs ${tab === t ? "bg-white/20" : "bg-slate-100 text-slate-500"}`}>{n}</span>
              </button>
            );
          })}
        </div>
        <div className="sm:ml-auto">
          <Select
            label="Class"
            value={classId}
            onChange={setClassId}
            options={[{ value: "all", label: "All my classes" }, ...myTeachingClassIds.map((id) => ({ value: id, label: findClass(id)?.name ?? id }))]}
          />
        </div>
      </div>

      {list.length === 0 ? (
        <Card>
          <EmptyState icon="edit" title={`Nothing ${tab === "Draft" ? "in drafts" : tab.toLowerCase()}`}>
            {tab === "Open" ? "Set an assignment or test and it will show here while learners can submit." : "Nothing to show in this view."}
          </EmptyState>
        </Card>
      ) : (
        <div className="space-y-3">
          {list.map((a) => {
            const subs = submissions.filter((s) => s.assessmentId === a.id);
            const done = subs.filter((s) => s.state === "Submitted" || s.state === "Late").length;
            return (
              <div key={a.id} className="flex flex-col gap-4 rounded-2xl bg-white p-5 ring-1 ring-royal-100/80 lg:flex-row lg:items-center">
                <Link href={`/staff/assessments/${a.id}`} className="group flex min-w-0 flex-1 items-start gap-4">
                  <KindIcon kind={a.kind} />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-semibold text-royal-950 group-hover:text-royal-700">{a.title}</h2>
                      <StatusBadge status={a.status} />
                    </div>
                    <p className="mt-0.5 text-sm text-slate-500">
                      {a.kind} · {findClass(a.classId)?.name} · {subjects.find((s) => s.id === a.subjectId)?.name}
                      {a.kind === "Test" && a.durationMinutes ? ` · ${a.durationMinutes} min time limit` : ""}
                      {a.totalMarks ? ` · ${a.totalMarks} marks` : ""}
                    </p>
                    <div className="mt-2">
                      {a.status === "Open" && <CountdownChip target={a.closesAt} now={now} label="Closes in" endedLabel="Closed" />}
                      {a.status === "Scheduled" && <CountdownChip target={a.opensAt} now={now} label="Opens in" endedLabel="Open" />}
                      {a.status === "Closed" && <span className="text-xs text-slate-500">Closed {formatDate(a.closesAt)}</span>}
                      {a.status === "Draft" && <span className="text-xs text-slate-500">Not visible to learners yet</span>}
                    </div>
                  </div>
                </Link>

                {a.status !== "Draft" && a.status !== "Scheduled" && subs.length > 0 && (
                  <div className="w-full lg:w-44">
                    <div className="mb-1.5 flex justify-between text-xs">
                      <span className="text-slate-500">Submitted</span>
                      <span className="font-semibold tabular-nums text-royal-950">
                        {done}/{subs.length}
                      </span>
                    </div>
                    <Progress value={(done / subs.length) * 100} tone={a.status === "Closed" ? "royal" : "green"} />
                  </div>
                )}

                <div className="flex flex-wrap gap-2 lg:justify-end">
                  {a.status === "Open" && (
                    <Button
                      variant="danger"
                      onClick={() => update(a.id, { closesAt: new Date(now).toISOString() }, `“${a.title}” closed. Learners can no longer submit.`)}
                    >
                      Close now
                    </Button>
                  )}
                  {a.status === "Scheduled" && <Button variant="outline" onClick={() => setOpening(a)}>Open now</Button>}
                  {a.status === "Closed" && <Button variant="outline" onClick={() => setOpening(a)}>Reopen</Button>}
                  <ButtonLinkSmall href={a.status === "Draft" ? `/staff/assessments/${a.id}/edit` : `/staff/assessments/${a.id}`} variant="ghost">
                    {a.status === "Draft" ? "Continue editing" : "View"}
                  </ButtonLinkSmall>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <OpenSubmissionsDrawer
        open={opening !== null}
        onClose={() => setOpening(null)}
        now={now}
        title={opening?.title ?? ""}
        reopening={opening ? assessmentStatus(opening, now) === "Closed" : false}
        onConfirm={(closesAt) => {
          if (!opening) return;
          update(opening.id, { opensAt: new Date(now).toISOString(), closesAt }, `“${opening.title}” is open for submissions (preview only)`);
          setOpening(null);
          setTab("Open");
        }}
      />

      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
