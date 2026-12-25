"use client";

import { useState } from "react";
import Drawer from "@/components/admin/Drawer";
import FormError from "@/components/admin/FormError";
import Toast from "@/components/admin/Toast";
import { Button, Card, inputCls } from "@/components/admin/ui";
import { useApiAction } from "@/components/admin/useApiAction";
import { classesService } from "@/services";
import type { ReferenceData, SubjectTeacher } from "@/types/api";
import { staffName } from "@/utils/labels";

/** The class's subjects and who teaches each, with an editor (Admin › Class page). */
export default function SubjectTeachersCard({
  classId,
  className,
  current,
  subjects,
  staff,
}: {
  classId: string;
  className: string;
  current: SubjectTeacher[];
  subjects: ReferenceData["subjects"];
  staff: ReferenceData["staff"];
}) {
  const [open, setOpen] = useState(false);
  const { run, pending, error, toast, setToast, clearError } = useApiAction();
  const teachers = staff.filter((s) => s.role === "teacher" || s.role === "head_teacher");

  async function save(form: HTMLFormElement) {
    const d = new FormData(form);
    const list = subjects
      .filter((s) => d.get(`on:${s.id}`) === "on")
      .map((s) => ({ subjectId: s.id, teacherId: String(d.get(`teacher:${s.id}`) ?? "") || null }));
    const done = await run(() => classesService.setSubjects(classId, list), { success: "Subject teachers saved. The timetable now uses them." });
    if (done) setOpen(false);
  }

  return (
    <>
      <Card
        title="Subject teachers"
        padded={false}
        action={
          <button
            type="button"
            onClick={() => {
              clearError();
              setOpen(true);
            }}
            className="text-sm font-semibold text-royal-600 hover:text-royal-800"
          >
            Edit
          </button>
        }
      >
        {current.length === 0 ? (
          <p className="px-5 py-6 text-sm text-slate-500">No subjects yet. Use Edit to choose them.</p>
        ) : (
          <ul className="divide-y divide-royal-50">
            {current.map((s) => (
              <li key={s.subjectId} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm">
                <span className="text-slate-600">{s.subject}</span>
                <span className={`text-right font-semibold ${s.teacher ? "text-royal-950" : "text-slate-400"}`}>{s.teacher ?? "Not assigned"}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title={`Subjects for ${className}`}
        description="Tick the subjects this class takes and choose who teaches each. Unticking a subject removes its lessons from the timetable."
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="subject-teachers" disabled={pending}>
              {pending ? "Saving…" : "Save"}
            </Button>
          </>
        }
      >
        <form
          id="subject-teachers"
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            save(e.currentTarget);
          }}
        >
          {subjects.map((s) => {
            const row = current.find((c) => c.subjectId === s.id);
            return (
              <div key={s.id} className="grid items-center gap-3 sm:grid-cols-[1fr_16rem]">
                <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold text-royal-950">
                  <input type="checkbox" name={`on:${s.id}`} defaultChecked={!!row} className="h-4 w-4 rounded accent-royal-700" />
                  {s.name}
                </label>
                <select name={`teacher:${s.id}`} aria-label={`${s.name} teacher`} className={inputCls} defaultValue={row?.teacherId ?? ""}>
                  <option value="">Not assigned</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {staffName(t)}
                    </option>
                  ))}
                </select>
              </div>
            );
          })}
          <div className="pt-2">
            <FormError message={error} />
          </div>
        </form>
      </Drawer>
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
