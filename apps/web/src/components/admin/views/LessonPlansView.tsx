"use client";

import { useState } from "react";
import Drawer from "@/components/admin/Drawer";
import Toast from "@/components/admin/Toast";
import { Badge, Button, Card, EmptyState, Field, inputCls, PageHeader, type BadgeTone } from "@/components/admin/ui";
import Icon from "@/components/ui/Icon";
import type { LessonNote, LessonNoteStatus } from "@/types/admin";
import { findClass, formatDate, subjects } from "@/utils/admin-data";
import { CURRENT_WEEK, lessonNotes as initial, teachingAssignments } from "@/utils/staff-data";

const statusTone: Record<LessonNoteStatus, BadgeTone> = { Draft: "slate", Submitted: "royal", Approved: "green", Returned: "red" };
const FIELDS: { key: "objectives" | "activities" | "resources" | "assessment"; label: string; hint: string; rows: number }[] = [
  { key: "objectives", label: "Learning objectives", hint: "What learners will know or be able to do by the end.", rows: 3 },
  { key: "activities", label: "Teaching and learning activities", hint: "Introduction, main activities and conclusion.", rows: 5 },
  { key: "resources", label: "Resources", hint: "Materials, pages and equipment.", rows: 2 },
  { key: "assessment", label: "Assessment", hint: "How you will check understanding.", rows: 2 },
];

const subjectName = (id: string) => subjects.find((s) => s.id === id)?.name ?? id;

export default function LessonPlansView() {
  const [notes, setNotes] = useState<LessonNote[]>(initial);
  const [editing, setEditing] = useState<LessonNote | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const weeks = [...new Set(notes.map((n) => n.week))].sort((a, b) => b - a);
  const counts = (s: LessonNoteStatus) => notes.filter((n) => n.status === s).length;
  const locked = editing ? editing.status === "Submitted" || editing.status === "Approved" : false;

  function newNote() {
    const a = teachingAssignments[0];
    setEditing({
      id: "",
      week: CURRENT_WEEK + 1,
      classId: a.classId,
      subjectId: a.subjectId,
      topic: "",
      objectives: "",
      activities: "",
      resources: "",
      assessment: "",
      status: "Draft",
      updatedAt: new Date().toISOString(),
    });
  }

  function save(form: HTMLFormElement, submit: boolean) {
    if (!editing) return;
    const d = new FormData(form);
    const [classId, subjectId] = String(d.get("assignment")).split(":");
    const next: LessonNote = {
      ...editing,
      id: editing.id || `ln${Date.now()}`,
      week: Number(d.get("week")),
      classId,
      subjectId,
      topic: String(d.get("topic")),
      objectives: String(d.get("objectives")),
      activities: String(d.get("activities")),
      resources: String(d.get("resources")),
      assessment: String(d.get("assessment")),
      status: submit ? "Submitted" : "Draft",
      feedback: submit ? undefined : editing.feedback,
      updatedAt: new Date().toISOString(),
    };
    setNotes((prev) => (editing.id ? prev.map((n) => (n.id === editing.id ? next : n)) : [next, ...prev]));
    setEditing(null);
    setToast(submit ? "Sent to the head teacher for approval (preview only)" : "Draft saved (preview only)");
  }

  return (
    <>
      <PageHeader
        title="Lesson plans"
        description="Plan each week's lessons and submit them to the head teacher for approval. Notes for learners go in Weekly notes."
        actions={
          <Button icon="plus" onClick={newNote}>
            New lesson plan
          </Button>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(["Draft", "Submitted", "Approved", "Returned"] as const).map((s) => (
          <div key={s} className="rounded-2xl bg-white px-4 py-3 ring-1 ring-royal-100/80">
            <p className="text-xs font-medium text-slate-500">{s}</p>
            <p className={`font-display text-2xl font-semibold ${s === "Returned" && counts(s) ? "text-rose-600" : "text-royal-950"}`}>{counts(s)}</p>
          </div>
        ))}
      </div>

      {notes.length === 0 ? (
        <Card>
          <EmptyState icon="book" title="No lesson plans yet">Start with next week&apos;s plan.</EmptyState>
        </Card>
      ) : (
        <div className="space-y-8">
          {weeks.map((w) => (
            <section key={w}>
              <h2 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-500">
                Week {w}
                {w === CURRENT_WEEK && <Badge tone="royal">This week</Badge>}
                {w === CURRENT_WEEK + 1 && <Badge tone="gold">Next week</Badge>}
              </h2>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {notes
                  .filter((n) => n.week === w)
                  .map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => setEditing(n)}
                      className="group flex flex-col rounded-2xl bg-white p-5 text-left ring-1 ring-royal-100/80 transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-royal-900/5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold uppercase tracking-wider text-royal-600">
                          {findClass(n.classId)?.name} · {subjectName(n.subjectId)}
                        </p>
                        <Badge tone={statusTone[n.status]}>{n.status}</Badge>
                      </div>
                      <h3 className="mt-2 font-semibold text-royal-950 group-hover:text-royal-700">
                        {n.topic || <span className="italic text-slate-400">Untitled draft</span>}
                      </h3>
                      {n.objectives && <p className="mt-1 line-clamp-2 text-sm text-slate-600">{n.objectives}</p>}
                      {n.feedback && (
                        <p
                          className={`mt-3 flex gap-2 rounded-xl px-3 py-2 text-xs ${
                            n.status === "Returned" ? "bg-rose-50 text-rose-800" : "bg-emerald-50 text-emerald-800"
                          }`}
                        >
                          <Icon name="message" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          {n.feedback}
                        </p>
                      )}
                      <p className="mt-auto pt-4 text-xs text-slate-500">Updated {formatDate(n.updatedAt)}</p>
                    </button>
                  ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <Drawer
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing?.id ? (locked ? "Lesson plan" : "Edit lesson plan") : "New lesson plan"}
        description={editing?.status === "Submitted" ? "Waiting for the head teacher. You can edit it again if it is returned." : undefined}
        footer={
          locked ? (
            <Button variant="ghost" onClick={() => setEditing(null)}>
              Close
            </Button>
          ) : (
            <>
              <Button variant="outline" type="submit" form="lesson-note" value="draft">
                Save draft
              </Button>
              <Button type="submit" form="lesson-note" value="submit" icon="check">
                Submit for approval
              </Button>
            </>
          )
        }
      >
        {editing && (
          <form
            id="lesson-note"
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
              save(e.currentTarget, submitter?.value === "submit");
            }}
          >
            {editing.status === "Returned" && editing.feedback && (
              <p className="flex gap-2 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800">
                <Icon name="message" className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  <strong>Head teacher:</strong> {editing.feedback}
                </span>
              </p>
            )}
            <fieldset disabled={locked} className="space-y-5 disabled:opacity-80">
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Week">
                  <input name="week" type="number" min={1} max={16} required defaultValue={editing.week} className={inputCls} />
                </Field>
                <div className="sm:col-span-2">
                  <Field label="Class and subject">
                    <select name="assignment" defaultValue={`${editing.classId}:${editing.subjectId}`} className={inputCls}>
                      {teachingAssignments.map((a) => (
                        <option key={`${a.classId}:${a.subjectId}`} value={`${a.classId}:${a.subjectId}`}>
                          {findClass(a.classId)?.name} · {subjectName(a.subjectId)}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
              </div>
              <Field label="Topic">
                <input name="topic" required defaultValue={editing.topic} className={inputCls} placeholder="e.g. Ratio and proportion" />
              </Field>
              {FIELDS.map((f) => (
                <Field key={f.key} label={f.label} hint={f.hint}>
                  <textarea name={f.key} rows={f.rows} defaultValue={editing[f.key]} className={inputCls} />
                </Field>
              ))}
            </fieldset>
          </form>
        )}
      </Drawer>

      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
