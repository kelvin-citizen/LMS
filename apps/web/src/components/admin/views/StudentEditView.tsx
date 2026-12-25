"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import FormError from "@/components/admin/FormError";
import Toast from "@/components/admin/Toast";
import { Button, ButtonLinkSmall, Card, Field, inputCls, PageHeader } from "@/components/admin/ui";
import { useApiAction } from "@/components/admin/useApiAction";
import { studentsService } from "@/services";
import type { Gender, Id, StudentDetail, StudentStatus, UpdateStudentInput } from "@/types/api";
import { studentStatusLabel, todayIso } from "@/utils/labels";

const STATUSES: { value: StudentStatus; hint: string }[] = [
  { value: "active", hint: "On roll this term" },
  { value: "withdrawn", hint: "Left the school" },
  { value: "graduated", hint: "Completed JHS 3" },
];

const RELATIONSHIPS = ["Parent", "Mother", "Father", "Grandparent", "Relative", "Guardian"];

/** A field's error from the API, under its input. */
function FieldMsg({ errors, name }: { errors: Record<string, string>; name: string }) {
  return errors[name] ? <span className="mt-1 block text-xs font-medium text-rose-700">{errors[name]}</span> : null;
}

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

export default function StudentEditView({ student, classes }: { student: StudentDetail; classes: { id: Id; name: string }[] }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [classId, setClassId] = useState(student.classId ?? "");
  const [status, setStatus] = useState<StudentStatus>(student.status);
  const { run, pending, error, fieldErrors, toast, setToast } = useApiAction();
  const name = `${student.firstName} ${student.lastName}`;
  const back = `/admin/students/${student.id}`;
  const className = (id: string | null) => classes.find((c) => c.id === id)?.name ?? "no class";
  const moving = classId !== (student.classId ?? "");
  const leaving = status !== "active" && status !== student.status;
  const guardian = student.guardians.find((g) => g.isPrimary) ?? student.guardians[0];

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const input: UpdateStudentInput = {
      firstName: text(form, "firstName"),
      lastName: text(form, "lastName"),
      dateOfBirth: text(form, "dateOfBirth"),
      gender: text(form, "gender") as Gender,
      admittedOn: text(form, "admittedOn") || undefined,
      medicalNotes: text(form, "medicalNotes") || null,
    };
    if (moving && classId) input.classId = classId;
    if (status !== student.status) {
      input.status = status;
      if (leaving) {
        input.statusNote = text(form, "statusNote") || null;
        input.leftOn = text(form, "leftOn") || undefined;
      }
    }
    if (guardian) {
      input.guardian = {
        fullName: text(form, "guardianName"),
        relationship: text(form, "relationship"),
        phone: text(form, "guardianPhone"),
        email: text(form, "guardianEmail") || null,
        secondContact: text(form, "secondContact") || null,
      };
    }
    const saved = await run(() => studentsService.update(student.id, input), { success: "Changes saved", refresh: false });
    if (saved) {
      router.push(back);
      void queryClient.invalidateQueries({ queryKey: ["admin"] });
    }
  }

  return (
    <>
      <PageHeader
        title={`Edit ${name}`}
        description={`${student.admissionNo} · currently in ${student.class?.name ?? "no class"}`}
        back={{ href: back, label: name }}
      />

      <form className="grid gap-6 lg:grid-cols-3" onSubmit={save}>
        <div className="space-y-6 lg:col-span-2">
          <FormError message={error} />
          <Card title="Learner">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="First name">
                <input required name="firstName" className={inputCls} defaultValue={student.firstName} />
                <FieldMsg errors={fieldErrors} name="firstName" />
              </Field>
              <Field label="Last name">
                <input required name="lastName" className={inputCls} defaultValue={student.lastName} />
                <FieldMsg errors={fieldErrors} name="lastName" />
              </Field>
              <Field label="Date of birth">
                <input required type="date" name="dateOfBirth" className={inputCls} defaultValue={student.dateOfBirth} />
                <FieldMsg errors={fieldErrors} name="dateOfBirth" />
              </Field>
              <Field label="Gender">
                <select name="gender" className={inputCls} defaultValue={student.gender}>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                </select>
              </Field>
              <Field label="Date admitted">
                <input type="date" name="admittedOn" className={inputCls} defaultValue={student.admittedOn} />
                <FieldMsg errors={fieldErrors} name="admittedOn" />
              </Field>
              <Field label="Admission number" hint="Set by the school; cannot be changed.">
                <input className={`${inputCls} bg-slate-50 text-slate-500`} value={student.admissionNo} readOnly />
              </Field>
            </div>
            <div className="mt-4">
              <Field label="Medical notes or allergies" hint="Visible to class teachers and the school office only.">
                <textarea rows={3} name="medicalNotes" className={inputCls} defaultValue={student.medicalNotes ?? ""} />
                <FieldMsg errors={fieldErrors} name="medicalNotes" />
              </Field>
            </div>
          </Card>

          <Card title="Parent or guardian">
            {guardian ? (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Full name">
                    <input required name="guardianName" className={inputCls} defaultValue={guardian.fullName} />
                    <FieldMsg errors={fieldErrors} name="guardian.fullName" />
                  </Field>
                  <Field label="Relationship">
                    <select name="relationship" className={inputCls} defaultValue={guardian.relationship}>
                      {[...new Set([guardian.relationship, ...RELATIONSHIPS])].map((r) => (
                        <option key={r}>{r}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Phone">
                    <input required type="tel" name="guardianPhone" className={inputCls} defaultValue={guardian.phone} />
                    <FieldMsg errors={fieldErrors} name="guardian.phone" />
                  </Field>
                  <Field label="Email">
                    <input type="email" name="guardianEmail" className={inputCls} defaultValue={guardian.email ?? ""} />
                    <FieldMsg errors={fieldErrors} name="guardian.email" />
                  </Field>
                </div>
                <div className="mt-4">
                  <Field label="Second contact (optional)" hint="Name and phone of someone to call if the guardian cannot be reached.">
                    <input name="secondContact" className={inputCls} defaultValue={guardian.secondContact ?? ""} />
                  </Field>
                </div>
              </>
            ) : (
              <p className="text-sm text-slate-500">This learner has no guardian on record.</p>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Class">
            <Field label="Class" hint={moving ? `Moves the learner from ${className(student.classId)} to ${className(classId)}.` : undefined}>
              <select name="classId" className={inputCls} value={classId} onChange={(e) => setClassId(e.target.value)}>
                {!student.classId && <option value="">No class</option>}
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <FieldMsg errors={fieldErrors} name="classId" />
            </Field>
          </Card>

          <Card title="Status">
            <div className="space-y-2">
              {STATUSES.map((s) => (
                <label
                  key={s.value}
                  className="flex cursor-pointer items-start gap-3 rounded-xl p-3 ring-1 ring-royal-100 has-[:checked]:bg-royal-50 has-[:checked]:ring-royal-500"
                >
                  <input
                    type="radio"
                    name="status"
                    value={s.value}
                    checked={status === s.value}
                    onChange={() => setStatus(s.value)}
                    className="mt-1 accent-royal-700"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-royal-950">{studentStatusLabel[s.value]}</span>
                    <span className="block text-xs text-slate-500">{s.hint}</span>
                  </span>
                </label>
              ))}
            </div>
            {leaving && (
              <div className="mt-3 space-y-3">
                <Field label="Date left">
                  <input type="date" name="leftOn" className={inputCls} defaultValue={todayIso()} />
                </Field>
                <Field label="Reason" hint="Kept on the learner's record.">
                  <textarea rows={2} name="statusNote" className={inputCls} />
                  <FieldMsg errors={fieldErrors} name="statusNote" />
                </Field>
              </div>
            )}
          </Card>

          <div className="flex justify-end gap-2">
            <ButtonLinkSmall href={back} variant="ghost">
              Cancel
            </ButtonLinkSmall>
            <Button type="submit" icon="check" disabled={pending}>
              {pending ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </div>
      </form>

      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
