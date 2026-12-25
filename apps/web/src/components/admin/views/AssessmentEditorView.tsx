"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { closePresets, KindIcon } from "@/components/admin/assessment-ui";
import { useNow } from "@/components/admin/Countdown";
import Toast from "@/components/admin/Toast";
import { Button, Card, Field, inputCls, PageHeader } from "@/components/admin/ui";
import Icon from "@/components/ui/Icon";
import type { Assessment, AssessmentKind, Question } from "@/types/admin";
import { findClass, subjects } from "@/utils/admin-data";
import { formatCountdown, formatDateTime, fromLocalInput, toLocalInput } from "@/utils/learning-data";
import { CURRENT_TEACHER_ID, teachingAssignments } from "@/utils/staff-data";

const HOUR = 3_600_000;
const newId = () => Math.random().toString(36).slice(2, 9);

function blankQuestion(type: Question["type"]): Question {
  return type === "multiple-choice"
    ? { id: newId(), type, prompt: "", options: ["", "", "", ""], answer: undefined, marks: 2 }
    : { id: newId(), type, prompt: "", marks: 2 };
}

export default function AssessmentEditorView({ base, initial, kind }: { base: number; initial?: Assessment; kind: AssessmentKind }) {
  const router = useRouter();
  const now = useNow(base, 30_000);
  const first = teachingAssignments[0];
  const [a, setA] = useState<Assessment>(
    initial ?? {
      id: "",
      kind,
      title: "",
      classId: first.classId,
      subjectId: first.subjectId,
      teacherId: CURRENT_TEACHER_ID,
      instructions: "",
      opensAt: new Date(base).toISOString(),
      closesAt: new Date(base + 24 * HOUR).toISOString(),
      published: false,
      durationMinutes: kind === "Test" ? 20 : undefined,
      allowLate: kind === "Assignment" ? false : undefined,
      totalMarks: kind === "Assignment" ? 20 : 0,
      questions: kind === "Test" ? [blankQuestion("multiple-choice")] : [],
      attachments: [],
    },
  );
  const [openMode, setOpenMode] = useState<"now" | "later">(initial && Date.parse(initial.opensAt) > base ? "later" : "now");
  const [submitWith, setSubmitWith] = useState({ text: true, file: true });
  const [toast, setToast] = useState<string | null>(null);

  const set = <K extends keyof Assessment>(key: K, value: Assessment[K]) => setA((prev) => ({ ...prev, [key]: value }));
  const setQuestion = (id: string, patch: Partial<Question>) =>
    setA((prev) => ({ ...prev, questions: prev.questions.map((q) => (q.id === id ? { ...q, ...patch } : q)) }));

  const isTest = a.kind === "Test";
  const totalMarks = isTest ? a.questions.reduce((s, q) => s + (q.marks || 0), 0) : a.totalMarks;
  const opensAt = openMode === "now" ? now : Date.parse(a.opensAt);
  const closesAt = Date.parse(a.closesAt);
  const isEditingLive = !!initial?.published;

  const problems: string[] = [];
  if (!a.title.trim()) problems.push("Add a title.");
  if (closesAt <= opensAt) problems.push("The closing time must be after the opening time.");
  if (closesAt <= now) problems.push("The closing time has already passed.");
  if (isTest) {
    if (a.questions.length === 0) problems.push("Add at least one question.");
    a.questions.forEach((q, i) => {
      if (!q.prompt.trim()) problems.push(`Question ${i + 1} needs a question.`);
      if (q.type === "multiple-choice") {
        const filled = (q.options ?? []).filter((o) => o.trim());
        if (filled.length < 2) problems.push(`Question ${i + 1} needs at least two options.`);
        if (q.answer === undefined || !q.options?.[q.answer]?.trim()) problems.push(`Mark the correct answer for question ${i + 1}.`);
      }
    });
    if (!a.durationMinutes || a.durationMinutes < 1) problems.push("Set a time limit.");
  } else if (!submitWith.text && !submitWith.file) {
    problems.push("Choose how learners will submit.");
  }

  function save(publish: boolean) {
    if (publish && problems.length) return;
    setToast(
      publish
        ? openMode === "now"
          ? "Published. Learners can submit now (preview only)"
          : `Scheduled to open ${formatDateTime(new Date(opensAt).toISOString())} (preview only)`
        : "Draft saved (preview only)",
    );
    setTimeout(() => router.push("/staff/assessments"), 1200);
  }

  return (
    <>
      <PageHeader
        title={initial ? `Edit ${a.kind.toLowerCase()}` : `New ${a.kind.toLowerCase()}`}
        back={{ href: initial ? `/staff/assessments/${initial.id}` : "/staff/assessments", label: initial ? initial.title : "Assignments & tests" }}
        actions={
          <>
            {!isEditingLive && (
              <Button variant="outline" onClick={() => save(false)}>
                Save draft
              </Button>
            )}
            <Button icon="check" disabled={problems.length > 0} onClick={() => save(true)}>
              {isEditingLive ? "Save changes" : openMode === "now" ? "Publish now" : "Schedule"}
            </Button>
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          {!initial && (
            <div className="grid grid-cols-2 gap-3">
              {(["Assignment", "Test"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() =>
                    setA((prev) => ({
                      ...prev,
                      kind: k,
                      durationMinutes: k === "Test" ? (prev.durationMinutes ?? 20) : undefined,
                      allowLate: k === "Assignment" ? (prev.allowLate ?? false) : undefined,
                      questions: k === "Test" && prev.questions.length === 0 ? [blankQuestion("multiple-choice")] : prev.questions,
                    }))
                  }
                  aria-pressed={a.kind === k}
                  className={`flex items-center gap-3 rounded-2xl bg-white p-4 text-left ring-2 transition ${
                    a.kind === k ? "ring-royal-600" : "ring-royal-100/80 hover:ring-royal-200"
                  }`}
                >
                  <KindIcon kind={k} />
                  <span>
                    <span className="block font-semibold text-royal-950">{k}</span>
                    <span className="block text-xs text-slate-500">
                      {k === "Test" ? "Timed questions, marked automatically where possible" : "Written work or a file, marked by you"}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          )}

          <Card title="Details">
            <div className="space-y-5">
              <Field label="Title">
                <input value={a.title} onChange={(e) => set("title", e.target.value)} className={inputCls} placeholder={isTest ? "e.g. Ratio and proportion quiz" : "e.g. Fractions in everyday life"} />
              </Field>
              <Field label="Class and subject">
                <select
                  value={`${a.classId}:${a.subjectId}`}
                  onChange={(e) => {
                    const [c, s] = e.target.value.split(":");
                    setA((prev) => ({ ...prev, classId: c, subjectId: s }));
                  }}
                  className={inputCls}
                >
                  {teachingAssignments.map((t) => (
                    <option key={`${t.classId}:${t.subjectId}`} value={`${t.classId}:${t.subjectId}`}>
                      {findClass(t.classId)?.name} · {subjects.find((s) => s.id === t.subjectId)?.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Instructions for learners">
                <textarea rows={4} value={a.instructions} onChange={(e) => set("instructions", e.target.value)} className={inputCls} />
              </Field>
            </div>
          </Card>

          {isTest ? (
            <Card title={`Questions · ${totalMarks} marks`}>
              <ol className="space-y-4">
                {a.questions.map((q, i) => (
                  <li key={q.id} className="rounded-2xl bg-slate-50 p-4 ring-1 ring-royal-100/60">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-royal-700 text-xs font-bold text-white">{i + 1}</span>
                      <select
                        value={q.type}
                        onChange={(e) => {
                          const type = e.target.value as Question["type"];
                          setQuestion(q.id, type === "multiple-choice" ? { type, options: q.options ?? ["", "", "", ""] } : { type, answer: undefined });
                        }}
                        aria-label={`Question ${i + 1} type`}
                        className="rounded-lg border border-royal-100 bg-white px-2 py-1.5 text-sm font-semibold text-royal-900"
                      >
                        <option value="multiple-choice">Multiple choice</option>
                        <option value="short-answer">Short answer</option>
                      </select>
                      <label className="ml-auto flex items-center gap-2 text-sm text-slate-600">
                        Marks
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={q.marks}
                          onChange={(e) => setQuestion(q.id, { marks: Math.max(0, Number(e.target.value)) })}
                          className="w-16 rounded-lg border border-royal-100 bg-white px-2 py-1.5 text-center"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => set("questions", a.questions.filter((x) => x.id !== q.id))}
                        aria-label={`Delete question ${i + 1}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Icon name="trash" className="h-4 w-4" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={q.prompt}
                      onChange={(e) => setQuestion(q.id, { prompt: e.target.value })}
                      placeholder="Type the question"
                      aria-label={`Question ${i + 1}`}
                      className={`${inputCls} mt-3`}
                    />
                    {q.type === "multiple-choice" ? (
                      <div className="mt-3 space-y-2">
                        <p className="text-xs text-slate-500">Select the correct answer.</p>
                        {(q.options ?? []).map((opt, oi) => (
                          <div key={oi} className="flex items-center gap-2">
                            <input
                              type="radio"
                              name={`answer-${q.id}`}
                              checked={q.answer === oi}
                              onChange={() => setQuestion(q.id, { answer: oi })}
                              aria-label={`Option ${oi + 1} is correct`}
                              className="h-4 w-4 accent-emerald-600"
                            />
                            <input
                              value={opt}
                              onChange={(e) => setQuestion(q.id, { options: q.options!.map((o, j) => (j === oi ? e.target.value : o)) })}
                              placeholder={`Option ${String.fromCharCode(65 + oi)}`}
                              className={`${inputCls} py-2 ${q.answer === oi ? "border-emerald-400 bg-emerald-50/50" : ""}`}
                            />
                            {(q.options?.length ?? 0) > 2 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setQuestion(q.id, {
                                    options: q.options!.filter((_, j) => j !== oi),
                                    answer: q.answer === oi ? undefined : q.answer !== undefined && q.answer > oi ? q.answer - 1 : q.answer,
                                  })
                                }
                                aria-label={`Remove option ${oi + 1}`}
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:text-rose-600"
                              >
                                <Icon name="close" className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        ))}
                        {(q.options?.length ?? 0) < 6 && (
                          <button
                            type="button"
                            onClick={() => setQuestion(q.id, { options: [...(q.options ?? []), ""] })}
                            className="text-sm font-semibold text-royal-600 hover:text-royal-800"
                          >
                            + Add option
                          </button>
                        )}
                      </div>
                    ) : (
                      <p className="mt-2 text-xs text-slate-500">Learners type an answer. You mark it from the submissions page.</p>
                    )}
                  </li>
                ))}
              </ol>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button variant="outline" icon="plus" onClick={() => set("questions", [...a.questions, blankQuestion("multiple-choice")])}>
                  Multiple choice
                </Button>
                <Button variant="outline" icon="plus" onClick={() => set("questions", [...a.questions, blankQuestion("short-answer")])}>
                  Short answer
                </Button>
              </div>
            </Card>
          ) : (
            <Card title="Work and marking">
              <div className="space-y-5">
                <Field label="Total marks">
                  <input
                    type="number"
                    min={1}
                    value={a.totalMarks}
                    onChange={(e) => set("totalMarks", Math.max(0, Number(e.target.value)))}
                    className={`${inputCls} w-32`}
                  />
                </Field>
                <div>
                  <p className="mb-2 text-sm font-semibold text-royal-950">Learners can submit</p>
                  <div className="flex flex-wrap gap-4 text-sm text-slate-700">
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={submitWith.text} onChange={(e) => setSubmitWith({ ...submitWith, text: e.target.checked })} className="h-4 w-4 accent-royal-700" />
                      Typed answer
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={submitWith.file} onChange={(e) => setSubmitWith({ ...submitWith, file: e.target.checked })} className="h-4 w-4 accent-royal-700" />
                      File or photo upload
                    </label>
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-sm font-semibold text-royal-950">Attachments for learners</p>
                  <ul className="space-y-2">
                    {a.attachments.map((f) => (
                      <li key={f.name} className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2 text-sm">
                        <Icon name="file" className="h-4 w-4 text-royal-600" />
                        <span className="flex-1 font-medium text-royal-950">{f.name}</span>
                        <span className="text-xs text-slate-500">{f.size}</span>
                        <button
                          type="button"
                          onClick={() => set("attachments", a.attachments.filter((x) => x.name !== f.name))}
                          aria-label={`Remove ${f.name}`}
                          className="text-slate-400 hover:text-rose-600"
                        >
                          <Icon name="close" className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={() => setToast("Uploading files comes once storage is connected")}
                    className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-royal-200 py-4 text-sm font-semibold text-royal-600 hover:bg-royal-50"
                  >
                    <Icon name="plus" className="h-4 w-4" />
                    Attach a worksheet or file
                  </button>
                </div>
              </div>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card title="When learners can submit">
            <div className="space-y-5">
              <fieldset className="space-y-2">
                <legend className="mb-2 text-sm font-semibold text-royal-950">Opens</legend>
                {(
                  [
                    ["now", "As soon as I publish"],
                    ["later", "At a set time"],
                  ] as const
                ).map(([v, label]) => (
                  <label key={v} className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 ring-1 ring-royal-100 has-[:checked]:bg-royal-50 has-[:checked]:ring-royal-500">
                    <input type="radio" checked={openMode === v} onChange={() => setOpenMode(v)} className="accent-royal-700" />
                    <span className="text-sm font-semibold text-royal-950">{label}</span>
                  </label>
                ))}
                {openMode === "later" && (
                  <input
                    type="datetime-local"
                    value={toLocalInput(a.opensAt)}
                    onChange={(e) => e.target.value && set("opensAt", fromLocalInput(e.target.value))}
                    aria-label="Opens at"
                    className={inputCls}
                  />
                )}
              </fieldset>

              <div>
                <Field label="Closes automatically at" hint="Ghana time (GMT). Submissions stop at this time.">
                  <input
                    type="datetime-local"
                    value={toLocalInput(a.closesAt)}
                    onChange={(e) => e.target.value && set("closesAt", fromLocalInput(e.target.value))}
                    className={inputCls}
                  />
                </Field>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {closePresets(opensAt).map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => set("closesAt", new Date(p.at).toISOString())}
                      className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-royal-50 hover:text-royal-800"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {isTest ? (
                <Field label="Time limit (minutes)" hint="Starts when a learner presses Start. The test submits itself when time runs out.">
                  <input
                    type="number"
                    min={1}
                    max={180}
                    value={a.durationMinutes ?? ""}
                    onChange={(e) => set("durationMinutes", Number(e.target.value))}
                    className={`${inputCls} w-32`}
                  />
                </Field>
              ) : (
                <label className="flex cursor-pointer items-start justify-between gap-4">
                  <span>
                    <span className="block text-sm font-semibold text-royal-950">Accept late work</span>
                    <span className="block text-xs text-slate-500">Learners can still submit after the deadline. It is marked late.</span>
                  </span>
                  <input type="checkbox" checked={!!a.allowLate} onChange={(e) => set("allowLate", e.target.checked)} className="mt-1 h-4 w-4 accent-royal-700" />
                </label>
              )}

              {closesAt > opensAt && (
                <p className="rounded-xl bg-royal-50 px-3 py-3 text-sm text-royal-900">
                  <Icon name="clock" className="mr-1.5 inline h-4 w-4 align-[-3px]" />
                  Open for <strong>{formatCountdown(closesAt - opensAt)}</strong>, from {openMode === "now" ? "publishing" : formatDateTime(new Date(opensAt).toISOString())} until{" "}
                  {formatDateTime(a.closesAt)}.
                </p>
              )}
            </div>
          </Card>

          {problems.length > 0 && (
            <Card title="Before you publish">
              <ul className="space-y-2 text-sm text-slate-600">
                {problems.slice(0, 6).map((p) => (
                  <li key={p} className="flex gap-2">
                    <Icon name="x" className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                    {p}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>

      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
