"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Drawer from "@/components/admin/Drawer";
import FormError from "@/components/admin/FormError";
import Toast from "@/components/admin/Toast";
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  inputCls,
  PageHeader,
  SearchInput,
  Select,
  statusTone,
  Table,
} from "@/components/admin/ui";
import { useApiAction } from "@/components/admin/useApiAction";
import Icon from "@/components/ui/Icon";
import { studentsService } from "@/services";
import type { CreateStudentInput, FeeStatus, Gender, Id, Paged, StudentRow, StudentStatus } from "@/types/api";
import { feeStatusLabel, studentStatusLabel } from "@/utils/labels";

export interface StudentsViewProps {
  page: Paged<StudentRow>;
  /** The filters the page was loaded with (from the URL). */
  filters: { status: StudentStatus | "all"; feeStatus?: FeeStatus; classId?: Id; q?: string };
  classes: { id: Id; name: string }[];
  openNew: boolean;
}

/** A field's error from the API, under its input. */
function FieldMsg({ errors, name }: { errors: Record<string, string>; name: string }) {
  return errors[name] ? <span className="mt-1 block text-xs font-medium text-rose-700">{errors[name]}</span> : null;
}

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

export default function StudentsView({ page, filters, classes, openNew }: StudentsViewProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(filters.q ?? "");
  const [adding, setAdding] = useState(openNew);
  const { run, pending, error, fieldErrors, toast, setToast, clearError } = useApiAction();

  /** Change URL filters; the server page loads the matching learners. Any filter change goes back to page 1. */
  function setFilters(next: Record<string, string | undefined>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(next)) {
      if (value === undefined || value === "") params.delete(key);
      else params.set(key, value);
    }
    if (!("page" in next)) params.delete("page");
    params.delete("new");
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  // Search as you type, a moment after the last key.
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const t = setTimeout(() => setFilters({ q: query.trim() || undefined }), 300);
    return () => clearTimeout(t);
    // setFilters reads the latest URL each time; only the typed text should restart the timer.
  }, [query]); // eslint-disable-line react-hooks/exhaustive-deps

  const pages = Math.max(1, Math.ceil(page.total / page.pageSize));
  const from = page.total === 0 ? 0 : (page.page - 1) * page.pageSize + 1;
  const to = Math.min(page.page * page.pageSize, page.total);

  function exportCsv() {
    // The browser downloads it straight from the API, sending the session cookie.
    window.location.href = studentsService.exportCsvUrl({
      classId: filters.classId,
      status: filters.status,
      feeStatus: filters.feeStatus,
      q: filters.q,
    });
  }

  async function addStudent(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const input: CreateStudentInput = {
      firstName: text(form, "firstName"),
      lastName: text(form, "lastName"),
      dateOfBirth: text(form, "dateOfBirth"),
      gender: text(form, "gender") as Gender,
      classId: text(form, "classId"),
      medicalNotes: text(form, "medicalNotes") || null,
      guardian: {
        fullName: text(form, "guardianName"),
        phone: text(form, "guardianPhone"),
        email: text(form, "guardianEmail") || null,
      },
    };
    const student = await run(() => studentsService.create(input));
    if (student) {
      setAdding(false);
      setToast(`${student.firstName} ${student.lastName} admitted as ${student.admissionNo}`);
    }
  }

  return (
    <>
      <PageHeader
        title="Students"
        description="Every learner on roll, their class, guardian and standing this term."
        actions={
          <>
            <Button variant="outline" icon="download" onClick={exportCsv} disabled={page.total === 0}>
              Export
            </Button>
            <Button
              icon="plus"
              onClick={() => {
                clearError();
                setAdding(true);
              }}
            >
              Add student
            </Button>
          </>
        }
      />

      <Card padded={false}>
        <div className="flex flex-col gap-3 border-b border-royal-50 p-4 lg:flex-row lg:items-center">
          <SearchInput value={query} onChange={setQuery} placeholder="Search name, ID or guardian" />
          <div className="flex flex-wrap gap-2 lg:ml-auto">
            <Select
              label="Class"
              value={filters.classId ?? "all"}
              onChange={(v) => setFilters({ class: v === "all" ? undefined : v })}
              options={[{ value: "all", label: "All classes" }, ...classes.map((c) => ({ value: c.id, label: c.name }))]}
            />
            <Select
              label="Fee status"
              value={filters.feeStatus ?? "all"}
              onChange={(v) => setFilters({ fees: v === "all" ? undefined : v })}
              options={[
                { value: "all", label: "Any fee status" },
                { value: "paid", label: "Paid" },
                { value: "part_paid", label: "Part paid" },
                { value: "owing", label: "Owing" },
              ]}
            />
            <Select
              label="Status"
              value={filters.status}
              onChange={(v) => setFilters({ status: v === "active" ? undefined : v })}
              options={[
                { value: "active", label: "Active" },
                { value: "withdrawn", label: "Withdrawn" },
                { value: "graduated", label: "Graduated" },
                { value: "all", label: "All statuses" },
              ]}
            />
          </div>
        </div>

        {page.items.length === 0 ? (
          <EmptyState title="No students match">Try a different name or clear the filters.</EmptyState>
        ) : (
          <Table head={["Student", "Class", "Guardian", "Attendance", "Fees", ""]}>
            {page.items.map((s) => {
              const name = `${s.firstName} ${s.lastName}`;
              return (
                <tr key={s.id} className="group hover:bg-slate-50/80">
                  <td className="px-5 py-3">
                    <Link href={`/admin/students/${s.id}`} className="flex items-center gap-3">
                      <Avatar name={name} size="sm" />
                      <span>
                        <span className="block font-semibold text-royal-950 group-hover:text-royal-700">{name}</span>
                        <span className="block text-xs text-slate-500">
                          {s.admissionNo}
                          {s.status !== "active" && <> · {studentStatusLabel[s.status]}</>}
                        </span>
                      </span>
                    </Link>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-slate-700">{s.className ?? "—"}</td>
                  <td className="px-5 py-3">
                    <span className="block text-slate-700">{s.guardianName ?? "—"}</span>
                    <span className="block text-xs text-slate-500">{s.guardianPhone}</span>
                  </td>
                  <td className="px-5 py-3">
                    {s.attendancePercent === null ? (
                      <span className="text-slate-400">—</span>
                    ) : (
                      <span className={`font-semibold tabular-nums ${s.attendancePercent < 88 ? "text-rose-600" : "text-royal-950"}`}>
                        {s.attendancePercent}%
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    {s.feeStatus ? (
                      <Badge tone={statusTone(feeStatusLabel[s.feeStatus])}>{feeStatusLabel[s.feeStatus]}</Badge>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <Link
                      href={`/admin/students/${s.id}`}
                      aria-label={`Open ${name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-royal-50 hover:text-royal-700"
                    >
                      <Icon name="chevron-right" className="h-4 w-4" />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </Table>
        )}

        <div className="flex items-center justify-between gap-4 border-t border-royal-50 px-5 py-3 text-sm text-slate-500">
          <span>{page.total === 0 ? "0 students" : `${from}–${to} of ${page.total}`}</span>
          <div className="flex gap-2">
            <Button variant="outline" disabled={page.page <= 1} onClick={() => setFilters({ page: String(page.page - 1) })}>
              Previous
            </Button>
            <Button variant="outline" disabled={page.page >= pages} onClick={() => setFilters({ page: String(page.page + 1) })}>
              Next
            </Button>
          </div>
        </div>
      </Card>

      <Drawer
        open={adding}
        onClose={() => setAdding(false)}
        title="Add student"
        description="Admit a new learner and place them in a class. Their admission number is given automatically."
        footer={
          <>
            <Button variant="ghost" onClick={() => setAdding(false)}>
              Cancel
            </Button>
            <Button type="submit" form="add-student" disabled={pending}>
              {pending ? "Saving…" : "Save student"}
            </Button>
          </>
        }
      >
        <form id="add-student" className="space-y-5" onSubmit={addStudent}>
          <FormError message={error} />
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Learner</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="First name">
              <input required className={inputCls} name="firstName" />
              <FieldMsg errors={fieldErrors} name="firstName" />
            </Field>
            <Field label="Last name">
              <input required className={inputCls} name="lastName" />
              <FieldMsg errors={fieldErrors} name="lastName" />
            </Field>
            <Field label="Date of birth">
              <input required type="date" className={inputCls} name="dateOfBirth" />
              <FieldMsg errors={fieldErrors} name="dateOfBirth" />
            </Field>
            <Field label="Gender">
              <select required className={inputCls} name="gender" defaultValue="">
                <option value="" disabled>
                  Select
                </option>
                <option value="female">Female</option>
                <option value="male">Male</option>
              </select>
              <FieldMsg errors={fieldErrors} name="gender" />
            </Field>
          </div>
          <Field label="Class">
            <select required className={inputCls} name="classId" defaultValue={filters.classId ?? ""}>
              <option value="" disabled>
                Select a class
              </option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <FieldMsg errors={fieldErrors} name="classId" />
          </Field>

          <p className="pt-2 text-xs font-bold uppercase tracking-wider text-slate-400">Parent or guardian</p>
          <Field label="Full name">
            <input required className={inputCls} name="guardianName" />
            <FieldMsg errors={fieldErrors} name="guardian.fullName" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Phone">
              <input required type="tel" className={inputCls} name="guardianPhone" placeholder="024 000 0000" />
              <FieldMsg errors={fieldErrors} name="guardian.phone" />
            </Field>
            <Field label="Email">
              <input type="email" className={inputCls} name="guardianEmail" />
              <FieldMsg errors={fieldErrors} name="guardian.email" />
            </Field>
          </div>
          <Field label="Medical notes or allergies" hint="Visible to class teachers and the school office only.">
            <textarea rows={3} className={inputCls} name="medicalNotes" />
            <FieldMsg errors={fieldErrors} name="medicalNotes" />
          </Field>
        </form>
      </Drawer>

      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
