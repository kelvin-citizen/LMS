"use client";

import { useState } from "react";
import Drawer from "@/components/admin/Drawer";
import Toast from "@/components/admin/Toast";
import { Badge, Button, Card, EmptyState, Field, inputCls, PageHeader, Select } from "@/components/admin/ui";
import Icon from "@/components/ui/Icon";
import type { WeeklyNote } from "@/types/admin";
import { findClass, formatDate, subjects } from "@/utils/admin-data";
import { sampleWeeklyNotes } from "@/utils/learning-data";
import { CURRENT_TEACHER_ID, CURRENT_WEEK, myTeachingClassIds, teachingAssignments } from "@/utils/staff-data";

// Notes teachers publish for learners to study each week. Not the same as lesson plans,
// which go to the head teacher.

const subjectName = (id: string) => subjects.find((s) => s.id === id)?.name ?? id;

export default function WeeklyNotesView() {
  const [notes, setNotes] = useState<WeeklyNote[]>(() => sampleWeeklyNotes().filter((n) => n.teacherId === CURRENT_TEACHER_ID));
  const [classId, setClassId] = useState("all");
  const [editing, setEditing] = useState<WeeklyNote | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const list = notes.filter((n) => classId === "all" || n.classId === classId);
  const weeks = [...new Set(list.map((n) => n.week))].sort((a, b) => b - a);

  function startNew() {
    const a = teachingAssignments.find((t) => classId === "all" || t.classId === classId) ?? teachingAssignments[0];
    setEditing({
      id: "",
      week: CURRENT_WEEK,
      classId: a.classId,
      subjectId: a.subjectId,
      teacherId: CURRENT_TEACHER_ID,
      title: "",
      summary: "",
      sections: [{ heading: "", body: "" }],
      keyWords: [],
      attachments: [],
      published: false,
      updatedAt: new Date().toISOString(),
    });
  }

  function save(publish: boolean) {
    if (!editing) return;
    const next = { ...editing, id: editing.id || `wn${Date.now()}`, published: publish, updatedAt: new Date().toISOString() };
    setNotes((prev) => (editing.id ? prev.map((n) => (n.id === editing.id ? next : n)) : [next, ...prev]));
    setEditing(null);
    setToast(publish ? `Published to ${findClass(next.classId)?.name} learners (preview only)` : "Draft saved (preview only)");
  }

  const placeholder = editing ? JSON.stringify(editing).match(/\[[^\]]+\]/) : null;
  const canPublish = editing && editing.title.trim() && editing.sections.some((s) => s.body.trim()) && !placeholder;

  return (
    <>
      <PageHeader
        title="Weekly notes"
        description="Notes your learners read in the student portal: what was taught each week and what to practise."
        actions={
          <>
            <Select
              label="Class"
              value={classId}
              onChange={setClassId}
              options={[{ value: "all", label: "All my classes" }, ...myTeachingClassIds.map((id) => ({ value: id, label: findClass(id)?.name ?? id }))]}
            />
            <Button icon="plus" onClick={startNew}>
              New notes
            </Button>
          </>
        }
      />

      {weeks.length === 0 ? (
        <Card>
          <EmptyState icon="file" title="No notes yet">Write this week&apos;s notes so learners can revise at home.</EmptyState>
        </Card>
      ) : (
        <div className="space-y-8">
          {weeks.map((w) => (
            <section key={w}>
              <h2 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-500">
                Week {w}
                {w === CURRENT_WEEK && <Badge tone="royal">This week</Badge>}
              </h2>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {list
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
                        <Badge tone={n.published ? "green" : "gold"}>{n.published ? "Published" : "Draft"}</Badge>
                      </div>
                      <h3 className="mt-2 font-semibold text-royal-950 group-hover:text-royal-700">{n.title}</h3>
                      <p className="mt-1 line-clamp-2 text-sm text-slate-600">{n.summary}</p>
                      <div className="mt-auto flex items-center gap-3 pt-4 text-xs text-slate-500">
                        <span>{n.sections.length} sections</span>
                        {n.attachments.length > 0 && (
                          <span className="flex items-center gap-1">
                            <Icon name="file" className="h-3.5 w-3.5" />
                            {n.attachments.length}
                          </span>
                        )}
                        <span className="ml-auto">Updated {formatDate(n.updatedAt, { day: "numeric", month: "short" })}</span>
                      </div>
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
        size="lg"
        title={editing?.id ? "Edit weekly notes" : "New weekly notes"}
        description={editing?.published ? "Published. Learners see changes as soon as you save." : "Learners can't see this until you publish."}
        footer={
          <>
            {editing?.published ? (
              <Button variant="outline" onClick={() => save(false)}>
                Unpublish
              </Button>
            ) : (
              <Button variant="outline" onClick={() => save(false)}>
                Save draft
              </Button>
            )}
            <Button icon="check" disabled={!canPublish} onClick={() => save(true)}>
              {editing?.published ? "Save changes" : "Publish to learners"}
            </Button>
          </>
        }
      >
        {editing && (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Week">
                <input
                  type="number"
                  min={1}
                  max={16}
                  value={editing.week}
                  onChange={(e) => setEditing({ ...editing, week: Number(e.target.value) })}
                  className={inputCls}
                />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Class and subject">
                  <select
                    value={`${editing.classId}:${editing.subjectId}`}
                    onChange={(e) => {
                      const [c, s] = e.target.value.split(":");
                      setEditing({ ...editing, classId: c, subjectId: s });
                    }}
                    className={inputCls}
                  >
                    {teachingAssignments.map((t) => (
                      <option key={`${t.classId}:${t.subjectId}`} value={`${t.classId}:${t.subjectId}`}>
                        {findClass(t.classId)?.name} · {subjectName(t.subjectId)}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
            </div>
            <Field label="Topic">
              <input value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className={inputCls} placeholder="e.g. Ratio and proportion" />
            </Field>
            <Field label="Summary" hint="One or two sentences learners see first.">
              <textarea rows={2} value={editing.summary} onChange={(e) => setEditing({ ...editing, summary: e.target.value })} className={inputCls} />
            </Field>

            <div>
              <p className="mb-2 text-sm font-semibold text-royal-950">Sections</p>
              <ol className="space-y-3">
                {editing.sections.map((sec, i) => (
                  <li key={i} className="rounded-2xl bg-slate-50 p-4 ring-1 ring-royal-100/60">
                    <div className="flex items-center gap-2">
                      <input
                        value={sec.heading}
                        onChange={(e) =>
                          setEditing({ ...editing, sections: editing.sections.map((s, j) => (j === i ? { ...s, heading: e.target.value } : s)) })
                        }
                        placeholder={`Section ${i + 1} heading`}
                        aria-label={`Section ${i + 1} heading`}
                        className={`${inputCls} font-semibold`}
                      />
                      {editing.sections.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setEditing({ ...editing, sections: editing.sections.filter((_, j) => j !== i) })}
                          aria-label={`Remove section ${i + 1}`}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Icon name="trash" className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    <textarea
                      rows={4}
                      value={sec.body}
                      onChange={(e) => setEditing({ ...editing, sections: editing.sections.map((s, j) => (j === i ? { ...s, body: e.target.value } : s)) })}
                      placeholder="Explain the idea, with a worked example."
                      aria-label={`Section ${i + 1} text`}
                      className={`${inputCls} mt-2 leading-relaxed`}
                    />
                  </li>
                ))}
              </ol>
              <Button variant="outline" icon="plus" className="mt-3" onClick={() => setEditing({ ...editing, sections: [...editing.sections, { heading: "", body: "" }] })}>
                Add section
              </Button>
            </div>

            <Field label="Key words" hint="Separate with commas. Shown as a vocabulary list.">
              <input
                value={editing.keyWords.join(", ")}
                onChange={(e) => setEditing({ ...editing, keyWords: e.target.value.split(",").map((k) => k.trimStart()) })}
                onBlur={() => setEditing({ ...editing, keyWords: editing.keyWords.map((k) => k.trim()).filter(Boolean) })}
                className={inputCls}
              />
            </Field>

            <div>
              <p className="mb-2 text-sm font-semibold text-royal-950">Attachments</p>
              {editing.attachments.map((f) => (
                <div key={f.name} className="mb-2 flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2 text-sm">
                  <Icon name="file" className="h-4 w-4 text-royal-600" />
                  <span className="flex-1 font-medium text-royal-950">{f.name}</span>
                  <span className="text-xs text-slate-500">{f.size}</span>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setToast("Uploading files comes once storage is connected")}
                className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-royal-200 py-4 text-sm font-semibold text-royal-600 hover:bg-royal-50"
              >
                <Icon name="plus" className="h-4 w-4" />
                Attach a worksheet, slides or a photo of the board
              </button>
            </div>

            {placeholder && (
              <p className="rounded-xl bg-gold-50 px-3 py-2.5 text-sm text-royal-900 ring-1 ring-gold-300">
                Replace the placeholder text {placeholder[0]} before publishing.
              </p>
            )}
          </div>
        )}
      </Drawer>

      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
