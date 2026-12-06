"use client";

import { useState } from "react";
import { KindIcon, OpenSubmissionsDrawer, StatusBadge, submissionTone } from "@/components/admin/assessment-ui";
import { CountdownChip, useNow } from "@/components/admin/Countdown";
import Drawer from "@/components/admin/Drawer";
import Toast from "@/components/admin/Toast";
import { Avatar, Badge, Button, ButtonLinkSmall, Card, Field, inputCls, PageHeader, StatCard, Table } from "@/components/admin/ui";
import Icon from "@/components/ui/Icon";
import type { Assessment, Question, Submission } from "@/types/admin";
import { findClass, findStudent, studentName, subjects } from "@/utils/admin-data";
import { assessmentStatus, formatDateTime } from "@/utils/learning-data";

const SAMPLE_SHORT_ANSWERS = [
  "A ratio compares two amounts, while a fraction shows part of a whole.",
  "3x = 15, so x = 5.",
  "Although it rained, we still went to school.",
];

/** Sample answers a learner gave, so the marking view has something to show. */
function sampleAnswer(q: Question, studentIndex: number, qi: number): number | string {
  if (q.type === "short-answer") return SAMPLE_SHORT_ANSWERS[(studentIndex + qi) % SAMPLE_SHORT_ANSWERS.length];
  const n = q.options?.length ?? 4;
  return (studentIndex + qi) % 4 === 0 ? ((q.answer ?? 0) + 1) % n : (q.answer ?? 0);
}

export default function AssessmentDetailView({
  base,
  assessment: initial,
  submissions: initialSubs,
}: {
  base: number;
  assessment: Assessment;
  submissions: Submission[];
}) {
  const now = useNow(base);
  const [a, setA] = useState(initial);
  const [subs, setSubs] = useState(initialSubs);
  const [tab, setTab] = useState<"submissions" | "questions">("submissions");
  const [opening, setOpening] = useState(false);
  const [viewing, setViewing] = useState<Submission | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const status = assessmentStatus(a, now);
  const handedIn = subs.filter((s) => s.state === "Submitted" || s.state === "Late");
  const scored = handedIn.filter((s) => s.score !== undefined);
  const average = scored.length ? Math.round((scored.reduce((t, s) => t + (s.score ?? 0), 0) / scored.length / a.totalMarks) * 100) : null;
  const unmarked = handedIn.length - scored.length;
  const unreturned = scored.filter((s) => !s.returned).length;
  const subject = subjects.find((s) => s.id === a.subjectId)?.name;

  // Once closed, anyone who never handed in has missed it.
  const stateFor = (s: Submission) =>
    status === "Closed" && (s.state === "Not started" || s.state === "In progress") ? "Missed" : s.state;

  const setScore = (studentId: string, score: number | undefined) =>
    setSubs((prev) => prev.map((s) => (s.studentId === studentId ? { ...s, score, returned: false } : s)));

  return (
    <>
      <PageHeader
        title={a.title}
        back={{ href: "/staff/assessments", label: "Assignments & tests" }}
        actions={
          <>
            <ButtonLinkSmall href={`/staff/assessments/${a.id}/edit`} variant="outline" icon="edit">
              Edit
            </ButtonLinkSmall>
            {status === "Open" && (
              <Button
                variant="danger"
                onClick={() => {
                  setA({ ...a, closesAt: new Date(now).toISOString() });
                  setToast("Submissions closed (preview only)");
                }}
              >
                Close submissions now
              </Button>
            )}
            {status === "Scheduled" && <Button onClick={() => setOpening(true)}>Open now</Button>}
            {status === "Closed" && <Button onClick={() => setOpening(true)}>Reopen submissions</Button>}
          </>
        }
      />

      <div className="mb-6 flex flex-col gap-4 rounded-2xl bg-white p-5 ring-1 ring-royal-100/80 sm:flex-row sm:items-center">
        <KindIcon kind={a.kind} className="h-12 w-12" />
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={status} />
            {status === "Open" && <CountdownChip target={a.closesAt} now={now} label="Closes in" endedLabel="Closed" />}
            {status === "Scheduled" && <CountdownChip target={a.opensAt} now={now} label="Opens in" endedLabel="Open" />}
          </div>
          <p className="mt-1.5 text-sm text-slate-600">
            {a.kind} · {findClass(a.classId)?.name} · {subject} · {a.totalMarks} marks
            {a.durationMinutes ? ` · ${a.durationMinutes} min time limit` : ""}
            {a.kind === "Assignment" ? (a.allowLate ? " · late work accepted" : " · no late work") : ""}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Opens {formatDateTime(a.opensAt)} · Closes {formatDateTime(a.closesAt)}
          </p>
        </div>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Handed in" value={`${handedIn.length}/${subs.length}`} icon="check" tone="green" hint={`${subs.filter((s) => s.state === "Late").length} late`} />
        <StatCard label="Not handed in" value={subs.length - handedIn.length} icon="clock" tone={status === "Closed" ? "red" : "gold"} hint={status === "Closed" ? "Missed the deadline" : "Still time to submit"} />
        <StatCard label="Waiting to be marked" value={unmarked} icon="edit" />
        <StatCard label="Class average" value={average === null ? "–" : `${average}%`} icon="chart" tone="gold" />
      </div>

      <div className="mb-5 flex gap-1 border-b border-royal-100">
        {(
          [
            ["submissions", "Submissions"],
            ["questions", a.kind === "Test" ? `Questions (${a.questions.length})` : "Instructions"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            aria-pressed={tab === k}
            className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
              tab === k ? "border-royal-700 text-royal-900" : "border-transparent text-slate-500 hover:text-royal-900"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "submissions" ? (
        <Card padded={false}>
          <div className="flex flex-col gap-3 border-b border-royal-50 p-4 sm:flex-row sm:items-center">
            <p className="text-sm text-slate-500">
              {a.kind === "Test" ? "Multiple-choice answers are marked automatically. Check short answers before returning marks." : "Enter a mark for each piece of work, then return marks to learners."}
            </p>
            <div className="flex gap-2 sm:ml-auto">
              {status !== "Closed" && subs.length - handedIn.length > 0 && (
                <Button variant="outline" icon="bell" onClick={() => setToast(`Reminder sent to ${subs.length - handedIn.length} learners (preview only)`)}>
                  Remind
                </Button>
              )}
              <Button
                icon="check"
                disabled={unreturned === 0}
                onClick={() => {
                  setSubs((prev) => prev.map((s) => (s.score !== undefined ? { ...s, returned: true } : s)));
                  setToast(`Marks returned to ${unreturned} learners (preview only)`);
                }}
              >
                Return marks{unreturned ? ` (${unreturned})` : ""}
              </Button>
            </div>
          </div>
          <Table head={["Learner", "Status", "Handed in", `Mark /${a.totalMarks}`, ""]}>
            {subs.map((s) => {
              const st = findStudent(s.studentId)!;
              const state = stateFor(s);
              const canMark = s.state === "Submitted" || s.state === "Late";
              return (
                <tr key={s.studentId}>
                  <td className="px-5 py-3">
                    <span className="flex items-center gap-3">
                      <Avatar name={studentName(st)} size="sm" />
                      <span className="font-semibold text-royal-950">{studentName(st)}</span>
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <Badge tone={submissionTone[state]}>{state}</Badge>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-slate-600">{s.submittedAt ? formatDateTime(s.submittedAt) : "–"}</td>
                  <td className="px-5 py-3">
                    {canMark ? (
                      <span className="flex items-center gap-2">
                        <input
                          type="number"
                          min={0}
                          max={a.totalMarks}
                          value={s.score ?? ""}
                          onChange={(e) =>
                            setScore(s.studentId, e.target.value === "" ? undefined : Math.min(a.totalMarks, Math.max(0, Number(e.target.value))))
                          }
                          aria-label={`Mark for ${studentName(st)}`}
                          className="w-20 rounded-lg border border-royal-100 px-2.5 py-1.5 text-center tabular-nums outline-none focus:border-royal-500 focus:ring-2 focus:ring-royal-100"
                        />
                        {s.returned && <Icon name="check" className="h-4 w-4 text-emerald-500" />}
                      </span>
                    ) : (
                      <span className="text-slate-400">–</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-right">
                    {canMark && (
                      <Button variant="ghost" className="!px-3 !py-1.5" onClick={() => setViewing(s)}>
                        Open
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
          </Table>
        </Card>
      ) : (
        <Card>
          {a.instructions && <p className="leading-relaxed text-slate-700">{a.instructions}</p>}
          {a.attachments.length > 0 && (
            <ul className="mt-4 space-y-2">
              {a.attachments.map((f) => (
                <li key={f.name} className="flex items-center gap-2 text-sm font-medium text-royal-800">
                  <Icon name="file" className="h-4 w-4" />
                  {f.name} <span className="text-xs text-slate-500">· {f.size}</span>
                </li>
              ))}
            </ul>
          )}
          {a.kind === "Test" && (
            <ol className="mt-6 space-y-5">
              {a.questions.map((q, i) => (
                <li key={q.id} className="rounded-xl bg-slate-50 p-4">
                  <p className="font-semibold text-royal-950">
                    {i + 1}. {q.prompt} <span className="text-xs font-normal text-slate-500">({q.marks} marks)</span>
                  </p>
                  {q.options ? (
                    <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                      {q.options.map((o, oi) => (
                        <li
                          key={oi}
                          className={`rounded-lg px-3 py-1.5 text-sm ${oi === q.answer ? "bg-emerald-50 font-semibold text-emerald-800 ring-1 ring-emerald-200" : "bg-white text-slate-600"}`}
                        >
                          {String.fromCharCode(65 + oi)}. {o}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1 text-xs text-slate-500">Short answer, marked by the teacher.</p>
                  )}
                </li>
              ))}
            </ol>
          )}
        </Card>
      )}

      <OpenSubmissionsDrawer
        open={opening}
        onClose={() => setOpening(false)}
        now={now}
        title={a.title}
        reopening={status === "Closed"}
        onConfirm={(closesAt) => {
          setA({ ...a, opensAt: new Date(now).toISOString(), closesAt });
          setOpening(false);
          setToast("Submissions are open (preview only)");
        }}
      />

      <Drawer
        open={viewing !== null}
        onClose={() => setViewing(null)}
        title={viewing ? studentName(findStudent(viewing.studentId)!) : ""}
        description={viewing?.submittedAt ? `Handed in ${formatDateTime(viewing.submittedAt)}${viewing.state === "Late" ? " · late" : ""}` : undefined}
        footer={
          <Button
            onClick={() => {
              setViewing(null);
              setToast("Feedback saved (preview only)");
            }}
          >
            Save
          </Button>
        }
      >
        {viewing && (
          <div className="space-y-6">
            {a.kind === "Test" ? (
              <ol className="space-y-4">
                {a.questions.map((q, qi) => {
                  const idx = subs.findIndex((s) => s.studentId === viewing.studentId);
                  const ans = sampleAnswer(q, idx, qi);
                  const correct = q.type === "multiple-choice" && ans === q.answer;
                  return (
                    <li key={q.id} className="rounded-xl bg-slate-50 p-4 text-sm">
                      <p className="font-semibold text-royal-950">
                        {qi + 1}. {q.prompt}
                      </p>
                      {q.type === "multiple-choice" ? (
                        <p className={`mt-2 flex items-center gap-2 font-medium ${correct ? "text-emerald-700" : "text-rose-700"}`}>
                          <Icon name={correct ? "check" : "x"} className="h-4 w-4" />
                          {q.options?.[ans as number]}
                          <span className="ml-auto text-xs text-slate-500">
                            {correct ? q.marks : 0}/{q.marks}
                          </span>
                        </p>
                      ) : (
                        <>
                          <p className="mt-2 rounded-lg bg-white p-3 text-slate-700 ring-1 ring-royal-100">{ans}</p>
                          <label className="mt-2 flex items-center justify-end gap-2 text-xs text-slate-500">
                            Mark
                            <input type="number" min={0} max={q.marks} defaultValue={q.marks} className="w-14 rounded-md border border-royal-100 px-2 py-1 text-center" />
                            /{q.marks}
                          </label>
                        </>
                      )}
                    </li>
                  );
                })}
              </ol>
            ) : (
              <div className="space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Submitted work</p>
                <div className="flex items-center gap-3 rounded-xl bg-slate-50 px-4 py-3 text-sm">
                  <Icon name="image" className="h-5 w-5 text-royal-600" />
                  <span className="flex-1 font-medium text-royal-950">photo-of-work.jpg</span>
                  <span className="text-xs text-slate-500">1.2 MB</span>
                </div>
                <p className="rounded-xl bg-white p-4 text-sm leading-relaxed text-slate-700 ring-1 ring-royal-100">
                  Sample typed answer. The learner&apos;s own work appears here once submissions are connected.
                </p>
              </div>
            )}
            <Field label={`Mark out of ${a.totalMarks}`}>
              <input
                type="number"
                min={0}
                max={a.totalMarks}
                value={subs.find((s) => s.studentId === viewing.studentId)?.score ?? ""}
                onChange={(e) => setScore(viewing.studentId, e.target.value === "" ? undefined : Math.min(a.totalMarks, Number(e.target.value)))}
                className={`${inputCls} w-32`}
              />
            </Field>
            <Field label="Feedback for the learner">
              <textarea rows={3} defaultValue={viewing.feedback} className={inputCls} placeholder="What went well, and one thing to improve." />
            </Field>
          </div>
        )}
      </Drawer>

      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
