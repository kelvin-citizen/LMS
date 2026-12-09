"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import FormError from "@/components/admin/FormError";
import Toast from "@/components/admin/Toast";
import { Avatar, Button, Card, EmptyState, inputCls, PageHeader, SearchInput, Select } from "@/components/admin/ui";
import { useApiAction } from "@/components/admin/useApiAction";
import { attendanceService } from "@/services";
import type { AttendanceMark, AttendanceOverviewRow, ReferenceData, Register } from "@/types/api";
import { staffName } from "@/utils/labels";

// Admin › Attendance, backed by the API. The staff portal still uses AttendanceView (sample data).

const MARKS: { key: AttendanceMark; label: string; short: string; on: string }[] = [
  { key: "present", label: "Present", short: "P", on: "bg-emerald-500 text-white ring-emerald-500" },
  { key: "late", label: "Late", short: "L", on: "bg-gold-400 text-royal-950 ring-gold-400" },
  { key: "absent", label: "Absent", short: "A", on: "bg-rose-500 text-white ring-rose-500" },
  { key: "excused", label: "Excused", short: "E", on: "bg-royal-600 text-white ring-royal-600" },
];

export default function AdminAttendanceView({
  classes,
  staff,
  overview,
  register,
  date,
  today,
}: {
  classes: ReferenceData["classes"];
  staff: ReferenceData["staff"];
  overview: AttendanceOverviewRow[];
  register: Register | null;
  date: string;
  today: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { run, pending, error, toast, setToast } = useApiAction();

  const roll = register?.students ?? [];
  const [marks, setMarks] = useState<Record<string, AttendanceMark>>(() =>
    Object.fromEntries(roll.filter((s) => s.mark).map((s) => [s.studentId, s.mark!])),
  );
  const [query, setQuery] = useState("");

  const cls = classes.find((c) => c.id === register?.classId);
  const teacher = staff.find((s) => s.id === cls?.teacherId);
  const counts = Object.fromEntries(MARKS.map((m) => [m.key, roll.filter((s) => marks[s.studentId] === m.key).length]));
  const unmarked = roll.filter((s) => !marks[s.studentId]).length;
  const taken = overview.filter((o) => o.taken).length;

  /** Class and date live in the URL, so the page loads that register from the API. */
  function select(next: { class?: string; date?: string }) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(next)) if (v) params.set(k, v);
    router.replace(`${pathname}?${params}`, { scroll: false });
  }

  async function save() {
    if (!register) return;
    await run(
      () =>
        attendanceService.save({
          classId: register.classId,
          date,
          marks: roll.map((s) => ({ studentId: s.studentId, mark: marks[s.studentId], note: s.note })),
        }),
      { success: `Register for ${cls?.name ?? "the class"} saved` },
    );
  }

  const q = query.trim().toLowerCase();

  return (
    <>
      <PageHeader
        title="Attendance"
        description="Take the daily register for a class. Absences can be followed up with guardians."
        actions={
          <>
            <Button
              variant="outline"
              disabled={!roll.length}
              onClick={() => setMarks(Object.fromEntries(roll.map((s) => [s.studentId, "present" as const])))}
            >
              Mark all present
            </Button>
            <Button icon="check" disabled={!roll.length || unmarked > 0 || pending} onClick={save}>
              {pending ? "Saving…" : "Save register"}
            </Button>
          </>
        }
      />

      {error && (
        <div className="mb-6">
          <FormError message={error} />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-4">
        <div className="space-y-6">
          <Card title="Register">
            <div className="space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-royal-950">Class</span>
                <Select
                  label="Class"
                  value={register?.classId ?? ""}
                  onChange={(v) => select({ class: v })}
                  options={classes.map((c) => ({
                    value: c.id,
                    label: overview.find((o) => o.classId === c.id)?.taken ? `${c.name} ✓` : c.name,
                  }))}
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-royal-950">Date</span>
                <input
                  type="date"
                  value={date}
                  max={today}
                  onChange={(e) => e.target.value && select({ date: e.target.value })}
                  className={inputCls}
                />
              </label>
              <p className="text-sm text-slate-500">Class teacher: {teacher ? staffName(teacher) : "Not assigned"}</p>
              <p className="text-sm text-slate-500">
                Registers taken this day: <span className="font-semibold text-royal-950">{taken}</span> of {overview.length}
                {register?.taken && <span className="ml-1 font-semibold text-emerald-600">· this one is saved</span>}
              </p>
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
              {cls?.name ?? "No class"} · {roll.length} learners
            </h2>
            <SearchInput value={query} onChange={setQuery} placeholder="Find a learner" />
          </div>
          {roll.length === 0 ? (
            <EmptyState icon="users" title="No learners">
              {cls ? "This class has no active learners." : "Add a class in Classes first."}
            </EmptyState>
          ) : (
            <ul className="divide-y divide-royal-50">
              {roll
                .map((s, i) => ({ s, i, name: `${s.firstName} ${s.lastName}` }))
                .filter(({ s, name }) => !q || `${name} ${s.admissionNo}`.toLowerCase().includes(q))
                .map(({ s, i, name }) => {
                  const current = marks[s.studentId];
                  return (
                    <li key={s.studentId} className="flex flex-col gap-3 px-5 py-3 sm:flex-row sm:items-center">
                      <span className="w-6 text-sm tabular-nums text-slate-400">{i + 1}</span>
                      <div className="flex flex-1 items-center gap-3">
                        <Avatar name={name} size="sm" />
                        <div>
                          <p className="font-semibold text-royal-950">{name}</p>
                          <p className="text-xs text-slate-500">
                            {s.termPercent === null ? "No registers yet this term" : `${s.termPercent}% this term`}
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-1.5" role="radiogroup" aria-label={`Attendance for ${name}`}>
                        {MARKS.map((m) => (
                          <button
                            key={m.key}
                            type="button"
                            role="radio"
                            aria-checked={current === m.key}
                            title={m.label}
                            onClick={() => setMarks((prev) => ({ ...prev, [s.studentId]: m.key }))}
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
          )}
        </Card>
      </div>

      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
