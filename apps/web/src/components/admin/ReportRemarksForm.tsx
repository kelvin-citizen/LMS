"use client";

import { useState, type FormEvent } from "react";
import FormError from "@/components/admin/FormError";
import Toast from "@/components/admin/Toast";
import { Button, Card, Field, inputCls } from "@/components/admin/ui";
import { useApiAction } from "@/components/admin/useApiAction";
import { resultsService } from "@/services";
import type { Id, ReportCardRemarks } from "@/types/api";

/** Edit the remarks, promotion and next-term date printed on a report card. Hidden when printing. */
export default function ReportRemarksForm({
  studentId,
  termId,
  remarks,
  classes,
}: {
  studentId: Id;
  termId: Id;
  remarks: ReportCardRemarks | null;
  classes: { id: Id; name: string }[];
}) {
  const [open, setOpen] = useState(false);
  const { run, pending, error, toast, setToast } = useApiAction();

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const value = (key: string) => String(form.get(key) ?? "").trim() || null;
    const saved = await run(
      () =>
        resultsService.saveRemarks(studentId, {
          termId,
          classTeacherRemark: value("classTeacherRemark"),
          headTeacherRemark: value("headTeacherRemark"),
          promotedToClassId: value("promotedToClassId"),
          nextTermBegins: value("nextTermBegins"),
        }),
      { success: "Report card remarks saved" },
    );
    if (saved) setOpen(false);
  }

  return (
    <div className="mx-auto mb-6 max-w-3xl print:hidden">
      {open ? (
        <Card title="Remarks and promotion">
          <form className="space-y-4" onSubmit={save}>
            <FormError message={error} />
            <Field label="Class teacher's remarks">
              <textarea name="classTeacherRemark" rows={2} className={inputCls} defaultValue={remarks?.classTeacherRemark ?? ""} />
            </Field>
            <Field label="Head teacher's remarks">
              <textarea name="headTeacherRemark" rows={2} className={inputCls} defaultValue={remarks?.headTeacherRemark ?? ""} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Promoted to">
                <select name="promotedToClassId" className={inputCls} defaultValue={remarks?.promotedToClassId ?? ""}>
                  <option value="">Not decided</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Next term begins">
                <input type="date" name="nextTermBegins" className={inputCls} defaultValue={remarks?.nextTermBegins ?? ""} />
              </Field>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" icon="check" disabled={pending}>
                {pending ? "Saving…" : "Save remarks"}
              </Button>
            </div>
          </form>
        </Card>
      ) : (
        <Button variant="outline" icon="edit" onClick={() => setOpen(true)}>
          Edit remarks
        </Button>
      )}
      <Toast message={toast} onDone={() => setToast(null)} />
    </div>
  );
}
