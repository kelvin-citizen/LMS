"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Drawer from "@/components/admin/Drawer";
import FormError from "@/components/admin/FormError";
import Toast from "@/components/admin/Toast";
import { Button, Field, inputCls } from "@/components/admin/ui";
import { useApiAction } from "@/components/admin/useApiAction";
import { classesService } from "@/services";
import type { ClassRecord, ReferenceData, SchoolLevel } from "@/types/api";
import type { IconName } from "@/types/home";
import { schoolLevelLabel, staffName } from "@/utils/labels";

const LEVELS: SchoolLevel[] = ["creche_nursery", "kindergarten", "primary", "jhs"];

function FieldMessage({ text }: { text?: string }) {
  return text ? <p className="mt-1 text-xs font-medium text-rose-600">{text}</p> : null;
}

/** "New class" or "Edit class" button that opens the class form in a drawer. */
export default function ClassFormButton({
  cls,
  staff,
  label,
  icon = "plus",
  variant = "primary",
}: {
  /** Leave out to create a new class. */
  cls?: ClassRecord;
  /** Active staff, for the class teacher list (from the reference data). */
  staff: ReferenceData["staff"];
  label: string;
  icon?: IconName;
  variant?: "primary" | "outline";
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { run, pending, error, fieldErrors, toast, setToast, clearError } = useApiAction();
  const teachers = staff.filter((s) => s.role === "teacher" || s.role === "head_teacher");

  async function submit(form: HTMLFormElement) {
    const d = new FormData(form);
    const input = {
      name: String(d.get("name") ?? "").trim(),
      level: String(d.get("level")) as SchoolLevel,
      room: String(d.get("room") ?? "").trim(),
      capacity: Number(d.get("capacity")),
      classTeacherId: String(d.get("classTeacherId") ?? "") || null,
    };
    if (cls) {
      const saved = await run(() => classesService.update(cls.id, input), { success: "Class updated" });
      if (saved) setOpen(false);
    } else {
      const created = await run(() => classesService.create({ ...input, code: String(d.get("code") ?? "").trim() }), { refresh: false });
      if (created) {
        setOpen(false);
        router.push(`/admin/classes/${created.id}`);
      }
    }
  }

  async function setArchived(archived: boolean) {
    if (!cls) return;
    const done = await run(() => (archived ? classesService.archive(cls.id) : classesService.restore(cls.id)), {
      success: archived ? "Class archived" : "Class restored",
    });
    if (done) setOpen(false);
  }

  return (
    <>
      <Button
        icon={icon}
        variant={variant}
        onClick={() => {
          clearError();
          setOpen(true);
        }}
      >
        {label}
      </Button>
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title={cls ? `Edit ${cls.name}` : "New class"}
        description={cls ? "Change the class teacher, room or capacity." : "Add a class. It starts with every subject and no subject teachers."}
        footer={
          <>
            {cls && (
              <Button
                variant={cls.archivedAt ? "outline" : "danger"}
                className="mr-auto"
                disabled={pending}
                onClick={() => setArchived(!cls.archivedAt)}
              >
                {cls.archivedAt ? "Restore class" : "Archive class"}
              </Button>
            )}
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="class-form" disabled={pending}>
              {pending ? "Saving…" : cls ? "Save changes" : "Create class"}
            </Button>
          </>
        }
      >
        <form
          id="class-form"
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            submit(e.currentTarget);
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Class name">
              <input required name="name" className={inputCls} defaultValue={cls?.name} placeholder="e.g. Basic 4B" />
              <FieldMessage text={fieldErrors.name} />
            </Field>
            {!cls && (
              <Field label="Short code" hint="Letters, numbers and dashes, e.g. b4b.">
                <input required name="code" pattern="[A-Za-z0-9\-]{1,20}" className={inputCls} placeholder="e.g. b4b" />
                <FieldMessage text={fieldErrors.code} />
              </Field>
            )}
            <Field label="Level">
              <select required name="level" className={inputCls} defaultValue={cls?.level ?? "primary"}>
                {LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {schoolLevelLabel[l]}
                  </option>
                ))}
              </select>
              <FieldMessage text={fieldErrors.level} />
            </Field>
            <Field label="Room">
              <input required name="room" className={inputCls} defaultValue={cls?.room} placeholder="e.g. Block B · 7" />
              <FieldMessage text={fieldErrors.room} />
            </Field>
            <Field label="Capacity">
              <input required type="number" min={1} max={200} name="capacity" className={inputCls} defaultValue={cls?.capacity ?? 30} />
              <FieldMessage text={fieldErrors.capacity} />
            </Field>
          </div>
          <Field label="Class teacher">
            <select name="classTeacherId" className={inputCls} defaultValue={cls?.classTeacherId ?? ""}>
              <option value="">Not assigned yet</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {staffName(t)}
                </option>
              ))}
            </select>
            <FieldMessage text={fieldErrors.classTeacherId} />
          </Field>
          {cls && !cls.archivedAt && <p className="text-xs text-slate-500">A class can only be archived once it has no learners.</p>}
          <FormError message={error} />
        </form>
      </Drawer>
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
