"use client";

import { useEffect, useState } from "react";
import { KindIcon } from "@/components/admin/assessment-ui";
import { CountdownChip, useNow } from "@/components/admin/Countdown";
import Toast from "@/components/admin/Toast";
import { Badge, Button, Card, inputCls, PageHeader } from "@/components/admin/ui";
import Icon from "@/components/ui/Icon";
import type { Assessment, Submission } from "@/types/admin";
import { assessmentStatus, formatCountdown, formatDateTime } from "@/utils/learning-data";
import { subjectName, teacherFor } from "@/utils/student-data";

type Answers = Record<string, number | string>;

function Feedback({ a, s }: { a: Assessment; s: Submission }) {
  if (!s.returned || s.score === undefined) return null;
  const pct = Math.round((s.score / a.totalMarks) * 100);
  return (
    <Card>
      <div className="flex items-center gap-5">
        <div
          className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full"
          style={{ background: `conic-gradient(var(--color-royal-600) ${pct * 3.6}deg, var(--color-royal-50) 0)` }}
        >
          <span className="flex h-16 w-16 flex-col items-center justify-center rounded-full bg-white">
            <span className="font-display text-xl font-semibold leading-none text-royal-950">{s.score}</span>
            <span className="text-[11px] text-slate-500">of {a.totalMarks}</span>
          </span>
        </div>
        <div>
          <p className="text-sm font-semibold text-emerald-700">Marked · {pct}%</p>
          {s.feedback && <p className="mt-1 leading-relaxed text-slate-700">“{s.feedback}”</p>}
          <p className="mt-1 text-xs text-slate-500">{teacherFor(a.subjectId)}</p>
        </div>
      </div>
    </Card>
  );
}

export default function StudentAssessmentView({ base, assessment: a, submission: initial }: { base: number; assessment: Assessment; submission: Submission }) {
  const now = useNow(base);
  const [sub, setSub] = useState(initial);
  const [text, setText] = useState("");
  const [file, setFile] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [current, setCurrent] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const status = assessmentStatus(a, now);
  const handedIn = sub.state === "Submitted" || sub.state === "Late";
  const canSubmitLate = status === "Closed" && a.kind === "Assignment" && !!a.allowLate;
  const canWork = !handedIn && (status === "Open" || canSubmitLate);

  // A test ends when the learner's time limit runs out or submissions close, whichever is first.
  const testEndsAt = startedAt !== null ? Math.min(startedAt + (a.durationMinutes ?? 0) * 60_000, Date.parse(a.closesAt)) : null;
  const timeLeft = testEndsAt !== null ? testEndsAt - now : null;
  const taking = a.kind === "Test" && startedAt !== null && !handedIn;

  function submitTest(auto: boolean) {
    const autoScore = a.questions.reduce((t, q) => t + (q.type === "multiple-choice" && answers[q.id] === q.answer ? q.marks : 0), 0);
    setSub({ ...sub, state: "Submitted", submittedAt: new Date().toISOString(), score: autoScore, returned: false });
    setConfirming(false);
    setToast(auto ? "Time's up. Your answers were handed in automatically." : "Test handed in (preview only)");
  }

  useEffect(() => {
    if (taking && timeLeft !== null && timeLeft <= 0) submitTest(true);
    // Only the clock should trigger the automatic hand-in.
  }, [taking, timeLeft]); // eslint-disable-line react-hooks/exhaustive-deps

  const header = (
    <PageHeader
      title={a.title}
      back={taking ? undefined : { href: "/student/assessments", label: "Assignments & tests" }}
      description={`${subjectName(a.subjectId)} · ${teacherFor(a.subjectId) ?? "Your teacher"}`}
    />
  );

  // ---- Taking a test -------------------------------------------------------------------------
  if (taking && timeLeft !== null) {
    const q = a.questions[current];
    const answered = a.questions.filter((x) => answers[x.id] !== undefined && answers[x.id] !== "").length;
    const urgent = timeLeft < 60_000 * 2;
    return (
      <>
        <div className="sticky top-16 z-10 -mx-4 mb-6 flex items-center gap-4 border-b border-royal-100 bg-white/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-royal-950">{a.title}</p>
            <p className="text-xs text-slate-500">
              {answered} of {a.questions.length} answered · answers save as you go
            </p>
          </div>
          <span
            role="timer"
            aria-live="off"
            className={`flex items-center gap-2 rounded-xl px-4 py-2 font-display text-xl font-semibold tabular-nums ${
              urgent ? "bg-rose-600 text-white" : "bg-royal-950 text-white"
            }`}
          >
            <Icon name="clock" className="h-5 w-5" />
            {formatCountdown(timeLeft)}
          </span>
        </div>

        <div className="grid gap-6 lg:grid-cols-4">
          <Card className="lg:col-span-3">
            <p className="text-sm font-semibold text-royal-600">
              Question {current + 1} of {a.questions.length} · {q.marks} marks
            </p>
            <h2 className="mt-2 text-xl font-semibold leading-snug text-royal-950">{q.prompt}</h2>
            {q.type === "multiple-choice" ? (
              <div className="mt-6 space-y-3" role="radiogroup" aria-label={`Question ${current + 1}`}>
                {q.options?.map((o, oi) => {
                  const on = answers[q.id] === oi;
                  return (
                    <button
                      key={oi}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setAnswers({ ...answers, [q.id]: oi })}
                      className={`flex w-full items-center gap-4 rounded-2xl px-4 py-3.5 text-left ring-2 transition ${
                        on ? "bg-royal-50 ring-royal-600" : "bg-white ring-royal-100 hover:ring-royal-300"
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${
                          on ? "bg-royal-700 text-white" : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {String.fromCharCode(65 + oi)}
                      </span>
                      <span className="font-medium text-royal-950">{o}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <textarea
                rows={6}
                value={(answers[q.id] as string) ?? ""}
                onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                placeholder="Type your answer"
                aria-label={`Answer to question ${current + 1}`}
                className={`${inputCls} mt-6 text-base leading-relaxed`}
              />
            )}
            <div className="mt-8 flex items-center justify-between gap-3 border-t border-royal-50 pt-5">
              <Button variant="outline" icon="arrow-left" disabled={current === 0} onClick={() => setCurrent(current - 1)}>
                Previous
              </Button>
              {current < a.questions.length - 1 ? (
                <Button onClick={() => setCurrent(current + 1)}>Next question</Button>
              ) : (
                <Button variant="gold" icon="check" onClick={() => setConfirming(true)}>
                  Finish test
                </Button>
              )}
            </div>
          </Card>

          <div className="space-y-4">
            <Card title="Questions">
              <div className="grid grid-cols-5 gap-2 lg:grid-cols-4">
                {a.questions.map((x, i) => {
                  const done = answers[x.id] !== undefined && answers[x.id] !== "";
                  return (
                    <button
                      key={x.id}
                      type="button"
                      onClick={() => setCurrent(i)}
                      aria-label={`Question ${i + 1}${done ? ", answered" : ""}`}
                      aria-current={i === current}
                      className={`flex h-10 items-center justify-center rounded-lg text-sm font-bold transition ${
                        i === current ? "ring-2 ring-royal-600 ring-offset-1" : ""
                      } ${done ? "bg-royal-700 text-white" : "bg-slate-100 text-slate-600 hover:bg-royal-50"}`}
                    >
                      {i + 1}
                    </button>
                  );
                })}
              </div>
            </Card>
            <Button variant="outline" className="w-full" onClick={() => setConfirming(true)}>
              Hand in now
            </Button>
          </div>
        </div>

        {confirming && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Hand in test">
            <button type="button" aria-label="Keep working" onClick={() => setConfirming(false)} className="absolute inset-0 bg-royal-950/50" />
            <div className="relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
              <h2 className="font-display text-xl font-semibold text-royal-950">Hand in your test?</h2>
              <p className="mt-2 text-sm text-slate-600">
                You have answered {answered} of {a.questions.length} questions. You can&apos;t change your answers after handing in.
              </p>
              <div className="mt-6 flex justify-end gap-2">
                <Button variant="ghost" onClick={() => setConfirming(false)}>
                  Keep working
                </Button>
                <Button icon="check" onClick={() => submitTest(false)}>
                  Hand in
                </Button>
              </div>
            </div>
          </div>
        )}
        <Toast message={toast} onDone={() => setToast(null)} />
      </>
    );
  }

  // ---- Overview: instructions, status and hand-in -----------------------------------------------
  const windowLeft = Date.parse(a.closesAt) - now;
  const shortWindow = a.kind === "Test" && a.durationMinutes && windowLeft < a.durationMinutes * 60_000;

  return (
    <>
      {header}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {handedIn && <Feedback a={a} s={sub} />}

          <Card>
            <div className="flex items-start gap-4">
              <KindIcon kind={a.kind} className="h-12 w-12" />
              <div>
                <p className="text-sm font-semibold text-royal-600">
                  {a.kind} · {a.totalMarks} marks{a.durationMinutes ? ` · ${a.durationMinutes} minutes` : ""}
                  {a.kind === "Test" ? ` · ${a.questions.length} questions` : ""}
                </p>
                <p className="mt-2 leading-relaxed text-slate-700">{a.instructions || "No instructions."}</p>
              </div>
            </div>
            {a.attachments.length > 0 && (
              <ul className="mt-5 space-y-2 border-t border-royal-50 pt-5">
                {a.attachments.map((f) => (
                  <li key={f.name}>
                    <button
                      type="button"
                      onClick={() => setToast("Downloads come once files are connected")}
                      className="flex w-full items-center gap-3 rounded-xl bg-slate-50 px-4 py-3 text-left text-sm hover:bg-royal-50"
                    >
                      <Icon name="file" className="h-5 w-5 text-royal-600" />
                      <span className="flex-1 font-semibold text-royal-950">{f.name}</span>
                      <span className="text-xs text-slate-500">{f.size}</span>
                      <Icon name="download" className="h-4 w-4 text-slate-400" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {a.kind === "Assignment" && canWork && (
            <Card title="Your work">
              {canSubmitLate && (
                <p className="mb-4 rounded-xl bg-gold-50 px-4 py-3 text-sm text-royal-900 ring-1 ring-gold-300">
                  The deadline has passed. Your teacher still accepts this work, but it will be marked late.
                </p>
              )}
              <textarea rows={7} value={text} onChange={(e) => setText(e.target.value)} placeholder="Type your answer here…" aria-label="Your answer" className={`${inputCls} leading-relaxed`} />
              {file ? (
                <div className="mt-3 flex items-center gap-3 rounded-xl bg-slate-50 px-4 py-3 text-sm">
                  <Icon name="image" className="h-5 w-5 text-royal-600" />
                  <span className="flex-1 font-medium text-royal-950">{file}</span>
                  <button type="button" onClick={() => setFile(null)} aria-label="Remove file" className="text-slate-400 hover:text-rose-600">
                    <Icon name="close" className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setFile("photo-of-my-work.jpg")}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-royal-200 py-5 text-sm font-semibold text-royal-600 hover:bg-royal-50"
                >
                  <Icon name="plus" className="h-4 w-4" />
                  Add a photo or file
                </button>
              )}
              <div className="mt-5 flex justify-end">
                <Button
                  variant="gold"
                  icon="check"
                  disabled={!text.trim() && !file}
                  onClick={() => {
                    setSub({ ...sub, state: canSubmitLate ? "Late" : "Submitted", submittedAt: new Date().toISOString() });
                    setToast("Handed in (preview only)");
                  }}
                >
                  Hand in
                </Button>
              </div>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card title="Status">
            <div className="space-y-4">
              {handedIn ? (
                <div className="flex items-center gap-3 rounded-xl bg-emerald-50 px-4 py-3 text-emerald-800">
                  <Icon name="check" className="h-5 w-5" />
                  <div>
                    <p className="font-semibold">{sub.state === "Late" ? "Handed in late" : "Handed in"}</p>
                    {sub.submittedAt && <p className="text-xs">{formatDateTime(sub.submittedAt)}</p>}
                  </div>
                </div>
              ) : status === "Scheduled" ? (
                <CountdownChip target={a.opensAt} now={now} label="Opens in" endedLabel="Open now" />
              ) : status === "Open" ? (
                <CountdownChip target={a.closesAt} now={now} label="Closes in" endedLabel="Closed" />
              ) : canSubmitLate ? (
                <Badge tone="gold">Overdue · late work accepted</Badge>
              ) : (
                <div className="flex items-center gap-3 rounded-xl bg-rose-50 px-4 py-3 text-rose-800">
                  <Icon name="x" className="h-5 w-5" />
                  <div>
                    <p className="font-semibold">Missed</p>
                    <p className="text-xs">Submissions closed. Speak to your teacher if you had a problem.</p>
                  </div>
                </div>
              )}
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-500">Opens</dt>
                  <dd className="text-right font-medium text-royal-950">{formatDateTime(a.opensAt)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-500">Closes</dt>
                  <dd className="text-right font-medium text-royal-950">{formatDateTime(a.closesAt)}</dd>
                </div>
              </dl>

              {handedIn && !sub.returned && (
                <p className="text-sm text-slate-600">
                  {a.kind === "Test" && sub.score !== undefined
                    ? "Your teacher will check your answers and release your mark."
                    : "Your teacher will mark this and you'll see your mark here."}
                </p>
              )}

              {handedIn && a.kind === "Assignment" && status === "Open" && !sub.returned && (
                <Button variant="outline" className="w-full" onClick={() => setSub({ ...sub, state: "Not started", submittedAt: undefined })}>
                  Unsubmit to make changes
                </Button>
              )}

              {a.kind === "Test" && canWork && status === "Open" && (
                <>
                  {shortWindow && (
                    <p className="rounded-xl bg-gold-50 px-3 py-2.5 text-xs text-royal-900 ring-1 ring-gold-300">
                      Submissions close in {formatCountdown(windowLeft)}, which is less than the {a.durationMinutes}-minute time limit. Your test will hand in when submissions close.
                    </p>
                  )}
                  <Button variant="gold" icon="clock" className="w-full" onClick={() => setStartedAt(Date.now())}>
                    Start test
                  </Button>
                  <p className="text-center text-xs text-slate-500">The timer starts when you press Start and can&apos;t be paused.</p>
                </>
              )}
            </div>
          </Card>
        </div>
      </div>
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
