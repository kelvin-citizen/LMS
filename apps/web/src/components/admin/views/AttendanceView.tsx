"use client";

import { useState } from "react";
import Toast from "@/components/admin/Toast";
import { Avatar, Button, Card, inputCls, PageHeader, SearchInput, Select } from "@/components/admin/ui";
import type { AttendanceMark } from "@/types/admin";
import { classes, findStaff, students, studentName } from "@/utils/admin-data";

const MARKS: { key: AttendanceMark; label: string; short: string; on: string }[] = [
  { key: "present", label: "Present", short: "P", on: "bg-emerald-500 text-white ring-emerald-500" },
  { key: "late", label: "Late", short: "L", on: "bg-gold-400 text-royal-950 ring-gold-400" },
  { key: "absent", label: "Absent", short: "A", on: "bg-rose-500 text-white ring-rose-500" },
  { key: "excused", label: "Excused", short: "E", on: "bg-royal-600 text-white ring-royal-600" },
];

const today = () => new Date().toISOString().slice(0, 10);

export default function AttendanceView({
  initialClass,
  classIds,
  description = "Take the daily register for a class. Absences can be followed up with guardians.",
}: {
  initialClass: string;
  /** Limit the class picker, e.g. to a teacher's own class. Defaults to every class. */
  classIds?: string[];
  description?: string;
}) {
  const classOptions = classIds ? classes.filter((c) => classIds.includes(c.id)) : classes;
  const [classId, setClassId] = useState(initialClass);
  const [date, setDate] = useState(today);
  const [marks, setMarks] = useState<Record<string, AttendanceMark>>({});
  const [toast, setToast] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const roll = students.filter((s) => s.classId === classId && s.status === "Active");
  const cls = classes.find((c) => c.id === classId)!;
  const teacher = findStaff(cls.teacherId);
  const markFor = (id: string): AttendanceMark | undefined => marks[`${classId}:${date}:${id}`];
  const setMark = (id: string, m: AttendanceMark) => setMarks((prev) => ({ ...prev, [`${classId}:${date}:${id}`]: m }));
  const counts = Object.fromEntries(MARKS.map((m) => [m.key, roll.filter((s) => markFor(s.id) === m.key).length]));
  const unmarked = roll.filter((s) => !markFor(s.id)).length;

  return (
    <>
      <PageHeader
        title="Attendance"
        description={description}
        actions={
          <>
            <Button variant="outline" onClick={() => roll.forEach((s) => setMark(s.id, "present"))}>
              Mark all present
            </Button>
            <Button
              icon="check"
              disabled={unmarked > 0}
              onClick={() => setToast(`Register for ${cls.name} saved (preview only)`)}
            >
              Save register
            </Button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-4">
        <div className="space-y-6">
          <Card title="Register">
            <div className="space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-royal-950">Class</span>
                <Select
                  label="Class"
                  value={classId}
                  onChange={setClassId}
                  options={classOptions.map((c) => ({ value: c.id, label: c.name }))}
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-royal-950">Date</span>
                <input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} className={inputCls} />
              </label>
              <p className="text-sm text-slate-500">Class teacher: {teacher?.name ?? "Not assigned"}</p>
            </div>
          </Card>

          <Card title="Summary">
            <ul className="space-y-3 text-sm">
              {MARKS.map((m) => (
                <li key={m.key} className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-600">
                    <span className={`flex h-6 w-6 items-center justify-center rounded-md text-xs font-bold ring-1 ${m.on}`}>{m.short}</span>
                    {m.label}
                  </span>
                  <span className="font-bold tabular-nums text-royal-950">{counts[m.key]}</span>
                </li>
              ))}
              <li className="flex items-center justify-between border-t border-royal-50 pt-3">
                <span className="text-slate-600">Not yet marked</span>
                <span className={`font-bold tabular-nums ${unmarked ? "text-rose-600" : "text-emerald-600"}`}>{unmarked}</span>
              </li>
            </ul>
          </Card>
        </div>

        <Card padded={false} className="lg:col-span-3">
          <div className="flex flex-col gap-3 border-b border-royal-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="font-bold text-royal-950">
              {cls.name} · {roll.length} learners
            </h2>
            <SearchInput value={query} onChange={setQuery} placeholder="Find a learner" />
          </div>
          <ul className="divide-y divide-royal-50">
            {roll
              .map((s, i) => ({ s, i }))
              .filter(({ s }) => !query.trim() || `${studentName(s)} ${s.id}`.toLowerCase().includes(query.trim().toLowerCase()))
              .map(({ s, i }) => {
              const current = markFor(s.id);
              return (
                <li key={s.id} className="flex flex-col gap-3 px-5 py-3 sm:flex-row sm:items-center">
                  <span className="w-6 text-sm tabular-nums text-slate-400">{i + 1}</span>
                  <div className="flex flex-1 items-center gap-3">
                    <Avatar name={studentName(s)} size="sm" />
                    <div>
                      <p className="font-semibold text-royal-950">{studentName(s)}</p>
                      <p className="text-xs text-slate-500">{s.attendance}% this term</p>
                    </div>
                  </div>
                  <div className="flex gap-1.5" role="radiogroup" aria-label={`Attendance for ${studentName(s)}`}>
                    {MARKS.map((m) => (
                      <button
                        key={m.key}
                        type="button"
                        role="radio"
                        aria-checked={current === m.key}
                        title={m.label}
                        onClick={() => setMark(s.id, m.key)}
                        className={`h-9 min-w-9 rounded-lg px-2 text-sm font-bold ring-1 ring-inset transition sm:px-3 ${
                          current === m.key ? m.on : "bg-white text-slate-500 ring-royal-100 hover:ring-royal-300"
                        }`}
                      >
                        <span className="sm:hidden">{m.short}</span>
                        <span className="hidden sm:inline">{m.label}</span>
                      </button>
                    ))}
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>

      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
