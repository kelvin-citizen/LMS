"use client";

import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import Drawer from "@/components/admin/Drawer";
import FormError from "@/components/admin/FormError";
import LessonGrid, { periodTime, WEEKDAY_NAMES, WEEKDAYS } from "@/components/admin/LessonGrid";
import Toast from "@/components/admin/Toast";
import { Button, Card, Field, inputCls, PageHeader, Select } from "@/components/admin/ui";
import { ApiError, timetableService, TimetableService } from "@/services";
import type { ClassLesson, Period, ReferenceData, SubjectTeacher, TimetableClash, Weekday } from "@/types/api";

const SUBJECT_COLOURS: Record<string, string> = {
  eng: "border-royal-600 bg-royal-50 text-royal-900",
  math: "border-gold-500 bg-gold-50 text-royal-950",
  sci: "border-emerald-500 bg-emerald-50 text-emerald-950",
  soc: "border-sky-500 bg-sky-50 text-sky-950",
  comp: "border-violet-500 bg-violet-50 text-violet-950",
  rme: "border-rose-400 bg-rose-50 text-rose-950",
  cad: "border-orange-400 bg-orange-50 text-orange-950",
  fre: "border-teal-500 bg-teal-50 text-teal-950",
};
const FALLBACK_COLOURS = Object.values(SUBJECT_COLOURS);

const key = (day: Weekday, period: number) => `${day}:${period}`;

/** Edit one class's week. The teacher for each lesson is the class's subject teacher. */
export default function TimetableEditorView({
  classId,
  classes,
  periods,
  slots,
  subjects,
  termLabel,
}: {
  classId: string;
  classes: ReferenceData["classes"];
  periods: Period[];
  /** The saved week. */
  slots: ClassLesson[];
  /** The subjects this class takes, with their teachers. */
  subjects: SubjectTeacher[];
  termLabel: string;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const pathname = usePathname();
  // subjectId for a changed period; null = made free.
  const [edits, setEdits] = useState<Record<string, string | null>>({});
  const [editing, setEditing] = useState<{ day: Weekday; period: number } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [clashes, setClashes] = useState<TimetableClash[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const className = classes.find((c) => c.id === classId)?.name ?? "Class";
  const subjectFor = (id: string) => subjects.find((s) => s.subjectId === id);
  const colourFor = (id: string) => {
    const s = subjectFor(id);
    const index = subjects.findIndex((x) => x.subjectId === id);
    return (s && SUBJECT_COLOURS[s.code]) ?? FALLBACK_COLOURS[Math.max(0, index) % FALLBACK_COLOURS.length];
  };
  const cellFor = (day: Weekday, period: number): string | null => {
    const k = key(day, period);
    if (k in edits) return edits[k];
    return slots.find((s) => s.day === day && s.period === period)?.subjectId ?? null;
  };
  const changed = Object.keys(edits).length;
  const current = editing ? cellFor(editing.day, editing.period) : null;

  const perSubject = subjects
    .map((s) => ({ ...s, n: WEEKDAYS.flatMap((d) => periods.map((p) => cellFor(d, p.period))).filter((id) => id === s.subjectId).length }))
    .filter((s) => s.n > 0);

  function changeClass(id: string) {
    if (changed && !window.confirm("Leave without saving your timetable changes?")) return;
    router.replace(`${pathname}?class=${id}`, { scroll: false });
  }

  async function save() {
    setSaving(true);
    setError(null);
    setClashes([]);
    try {
      // The API replaces the whole week, so send every period: a subject or a free period.
      const week = WEEKDAYS.flatMap((day) => periods.map((p) => ({ day, period: p.period, subjectId: cellFor(day, p.period) })));
      const result = await timetableService.save(classId, week);
      setEdits({});
      setToast(`${className} timetable saved · ${result.saved} lessons`);
      void queryClient.invalidateQueries({ queryKey: ["admin"] });
    } catch (err) {
      setClashes(TimetableService.clashes(err));
      setError(err instanceof ApiError ? err.message : "Could not save the timetable.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Timetable"
        description={`Each class's weekly lessons for ${termLabel}. Click a period to change the subject.`}
        actions={
          <>
            <Select label="Class" value={classId} onChange={changeClass} options={classes.map((c) => ({ value: c.id, label: c.name }))} />
            <Button variant="outline" icon="download" onClick={() => window.print()}>
              Print
            </Button>
            <Button icon="check" disabled={changed === 0 || saving} onClick={save}>
              {saving ? "Saving…" : `Save${changed ? ` (${changed})` : ""}`}
            </Button>
          </>
        }
      />

      {(error || clashes.length > 0) && (
        <div className="mb-5 space-y-3 print:hidden">
          <FormError message={error} />
          {clashes.length > 0 && (
            <Card title="Teacher clashes" padded={false}>
              <ul className="divide-y divide-royal-50 text-sm">
                {clashes.map((c) => (
                  <li key={`${c.day}-${c.period}-${c.teacher}`} className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5">
                    <span className="font-semibold text-royal-950">
                      {WEEKDAY_NAMES[c.day]}, period {c.period}
                    </span>
                    <span className="text-slate-600">
                      {c.teacher} already teaches {c.otherClass} then
                    </span>
                  </li>
                ))}
              </ul>
              <p className="border-t border-royal-50 px-5 py-3 text-xs text-slate-500">
                Move the lesson to another period, or change the subject teacher on the class page.
              </p>
            </Card>
          )}
        </div>
      )}

      <div className="mb-5 flex flex-wrap items-center gap-2 print:hidden">
        {perSubject.map((s) => (
          <span key={s.subjectId} className={`rounded-full border-l-4 px-3 py-1 text-xs font-semibold ${colourFor(s.subjectId)}`}>
            {s.subject} · {s.n}
          </span>
        ))}
        <Link href={`/admin/classes/${classId}`} className="ml-auto text-sm font-semibold text-royal-600 hover:text-royal-800">
          Open class
        </Link>
      </div>

      <LessonGrid
        periods={periods}
        cell={(d, period) => {
          const subjectId = cellFor(d, period);
          const subject = subjectId ? subjectFor(subjectId) : undefined;
          const edited = key(d, period) in edits;
          return (
            <button
              type="button"
              onClick={() => setEditing({ day: d, period })}
              aria-label={`${WEEKDAY_NAMES[d]} period ${period}: ${subject?.subject ?? "free"}. Change`}
              className={`h-full w-full rounded-lg border-l-4 px-2.5 py-1.5 text-left transition hover:ring-2 hover:ring-royal-300 ${
                subjectId ? colourFor(subjectId) : "border-dashed border-slate-300 bg-white text-slate-400"
              } ${edited ? "ring-2 ring-gold-400" : ""}`}
            >
              {subjectId ? (
                <>
                  <span className="block truncate font-semibold">{subject?.subject ?? "Subject removed"}</span>
                  <span className="block truncate text-xs opacity-75">{subject?.teacher ?? "No teacher"}</span>
                </>
              ) : (
                <span className="text-xs font-semibold">Free · add</span>
              )}
            </button>
          );
        }}
      />
      <p className="mt-3 text-xs text-slate-500 print:hidden">Changed periods are outlined in gold until you save.</p>

      <Drawer
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing ? `${WEEKDAY_NAMES[editing.day]}, period ${editing.period}` : ""}
        description={`${className} · ${(() => {
          const p = periods.find((x) => x.period === editing?.period);
          return p ? periodTime(p) : "";
        })()}`}
        footer={
          <>
            {current && (
              <Button
                variant="danger"
                onClick={() => {
                  setEdits((e) => ({ ...e, [key(editing!.day, editing!.period)]: null }));
                  setEditing(null);
                }}
              >
                Make free period
              </Button>
            )}
            <Button type="submit" form="slot-form" disabled={subjects.length === 0}>
              Done
            </Button>
          </>
        }
      >
        {editing && (
          <form
            id="slot-form"
            key={`${editing.day}-${editing.period}`}
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              const subjectId = String(new FormData(e.currentTarget).get("subject"));
              setEdits((prev) => ({ ...prev, [key(editing.day, editing.period)]: subjectId }));
              setEditing(null);
            }}
          >
            {subjects.length === 0 ? (
              <p className="text-sm text-slate-600">
                This class has no subjects yet. Choose them on the{" "}
                <Link href={`/admin/classes/${classId}`} className="font-semibold text-royal-700 underline">
                  class page
                </Link>
                .
              </p>
            ) : (
              <>
                <Field label="Subject">
                  <select name="subject" className={inputCls} defaultValue={current ?? subjects[0].subjectId}>
                    {subjects.map((s) => (
                      <option key={s.subjectId} value={s.subjectId}>
                        {s.subject}
                        {s.teacher ? ` · ${s.teacher}` : " · no teacher"}
                      </option>
                    ))}
                  </select>
                </Field>
                <p className="text-xs text-slate-500">
                  Each lesson is taught by the class&apos;s subject teacher. To change who teaches a subject, edit the subject teachers on the{" "}
                  <Link href={`/admin/classes/${classId}`} className="font-semibold text-royal-700 underline">
                    class page
                  </Link>
                  .
                </p>
              </>
            )}
          </form>
        )}
      </Drawer>

      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
