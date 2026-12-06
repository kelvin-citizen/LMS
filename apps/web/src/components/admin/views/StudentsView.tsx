"use client";

import Link from "next/link";
import { useState } from "react";
import Drawer from "@/components/admin/Drawer";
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
import Icon from "@/components/ui/Icon";
import { classes, findClass, students, studentName } from "@/utils/admin-data";

const PAGE_SIZE = 12;

export default function StudentsView({ openNew, initialClass }: { openNew: boolean; initialClass: string }) {
  const [query, setQuery] = useState("");
  const [classId, setClassId] = useState(initialClass);
  const [status, setStatus] = useState("Active");
  const [fees, setFees] = useState("all");
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(openNew);
  const [toast, setToast] = useState<string | null>(null);

  const q = query.trim().toLowerCase();
  const filtered = students.filter(
    (s) =>
      (classId === "all" || s.classId === classId) &&
      (status === "all" || s.status === status) &&
      (fees === "all" || s.feeStatus === fees) &&
      (!q || `${studentName(s)} ${s.id} ${s.guardian}`.toLowerCase().includes(q)),
  );
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  // Reset to page 1 whenever a filter changes.
  const filter =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setPage(1);
    };

  return (
    <>
      <PageHeader
        title="Students"
        description="Every learner on roll, their class, guardian and standing this term."
        actions={
          <>
            <Button variant="outline" icon="download" onClick={() => setToast("Export will be available once records are connected")}>
              Export
            </Button>
            <Button icon="plus" onClick={() => setAdding(true)}>
              Add student
            </Button>
          </>
        }
      />

      <Card padded={false}>
        <div className="flex flex-col gap-3 border-b border-royal-50 p-4 lg:flex-row lg:items-center">
          <SearchInput value={query} onChange={filter(setQuery)} placeholder="Search name, ID or guardian" />
          <div className="flex flex-wrap gap-2 lg:ml-auto">
            <Select
              label="Class"
              value={classId}
              onChange={filter(setClassId)}
              options={[{ value: "all", label: "All classes" }, ...classes.map((c) => ({ value: c.id, label: c.name }))]}
            />
            <Select
              label="Fee status"
              value={fees}
              onChange={filter(setFees)}
              options={[
                { value: "all", label: "Any fee status" },
                { value: "Paid", label: "Paid" },
                { value: "Part paid", label: "Part paid" },
                { value: "Owing", label: "Owing" },
              ]}
            />
            <Select
              label="Status"
              value={status}
              onChange={filter(setStatus)}
              options={[
                { value: "Active", label: "Active" },
                { value: "Withdrawn", label: "Withdrawn" },
                { value: "all", label: "All statuses" },
              ]}
            />
          </div>
        </div>

        {rows.length === 0 ? (
          <EmptyState title="No students match">Try a different name or clear the filters.</EmptyState>
        ) : (
          <Table head={["Student", "Class", "Guardian", "Attendance", "Fees", ""]}>
            {rows.map((s) => (
              <tr key={s.id} className="group hover:bg-slate-50/80">
                <td className="px-5 py-3">
                  <Link href={`/admin/students/${s.id}`} className="flex items-center gap-3">
                    <Avatar name={studentName(s)} size="sm" />
                    <span>
                      <span className="block font-semibold text-royal-950 group-hover:text-royal-700">{studentName(s)}</span>
                      <span className="block text-xs text-slate-500">
                        {s.id}
                        {s.status !== "Active" && <> · {s.status}</>}
                      </span>
                    </span>
                  </Link>
                </td>
                <td className="whitespace-nowrap px-5 py-3 text-slate-700">{findClass(s.classId)?.name}</td>
                <td className="px-5 py-3">
                  <span className="block text-slate-700">{s.guardian}</span>
                  <span className="block text-xs text-slate-500">{s.guardianPhone}</span>
                </td>
                <td className="px-5 py-3">
                  <span className={`font-semibold tabular-nums ${s.attendance < 88 ? "text-rose-600" : "text-royal-950"}`}>
                    {s.attendance}%
                  </span>
                </td>
                <td className="px-5 py-3">
                  <Badge tone={statusTone(s.feeStatus)}>{s.feeStatus}</Badge>
                </td>
                <td className="px-5 py-3 text-right">
                  <Link
                    href={`/admin/students/${s.id}`}
                    aria-label={`Open ${studentName(s)}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-royal-50 hover:text-royal-700"
                  >
                    <Icon name="chevron-right" className="h-4 w-4" />
                  </Link>
                </td>
              </tr>
            ))}
          </Table>
        )}

        <div className="flex items-center justify-between gap-4 border-t border-royal-50 px-5 py-3 text-sm text-slate-500">
          <span>
            {filtered.length === 0
              ? "0 students"
              : `${(current - 1) * PAGE_SIZE + 1}–${Math.min(current * PAGE_SIZE, filtered.length)} of ${filtered.length}`}
          </span>
          <div className="flex gap-2">
            <Button variant="outline" disabled={current === 1} onClick={() => setPage(current - 1)}>
              Previous
            </Button>
            <Button variant="outline" disabled={current === pages} onClick={() => setPage(current + 1)}>
              Next
            </Button>
          </div>
        </div>
      </Card>

      <Drawer
        open={adding}
        onClose={() => setAdding(false)}
        title="Add student"
        description="Admit a new learner and place them in a class."
        footer={
          <>
            <Button variant="ghost" onClick={() => setAdding(false)}>
              Cancel
            </Button>
            <Button type="submit" form="add-student">
              Save student
            </Button>
          </>
        }
      >
        <form
          id="add-student"
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            setAdding(false);
            setToast("Student saved (preview only, nothing was stored)");
          }}
        >
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Learner</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="First name">
              <input required className={inputCls} name="firstName" />
            </Field>
            <Field label="Last name">
              <input required className={inputCls} name="lastName" />
            </Field>
            <Field label="Date of birth">
              <input required type="date" className={inputCls} name="dob" />
            </Field>
            <Field label="Gender">
              <select required className={inputCls} name="gender" defaultValue="">
                <option value="" disabled>
                  Select
                </option>
                <option>Female</option>
                <option>Male</option>
              </select>
            </Field>
          </div>
          <Field label="Class">
            <select required className={inputCls} name="class" defaultValue={classId === "all" ? "" : classId}>
              <option value="" disabled>
                Select a class
              </option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>

          <p className="pt-2 text-xs font-bold uppercase tracking-wider text-slate-400">Parent or guardian</p>
          <Field label="Full name">
            <input required className={inputCls} name="guardian" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Phone">
              <input required type="tel" className={inputCls} name="guardianPhone" placeholder="024 000 0000" />
            </Field>
            <Field label="Email">
              <input type="email" className={inputCls} name="guardianEmail" />
            </Field>
          </div>
          <Field label="Medical notes or allergies" hint="Visible to class teachers and the school office only.">
            <textarea rows={3} className={inputCls} name="medical" />
          </Field>
        </form>
      </Drawer>

      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
