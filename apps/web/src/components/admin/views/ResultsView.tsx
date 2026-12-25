"use client";

import { useState } from "react";
import Toast from "@/components/admin/Toast";
import Link from "next/link";
import { Badge, Button, Card, PageHeader, SearchInput, Select, StatCard, Table } from "@/components/admin/ui";
import { classes, CURRENT_TERM, findStudent, gradeFor, sampleResults, studentName, subjects } from "@/utils/admin-data";

type Scores = Record<string, { classScore: string; examScore: string }>;

function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

const clamp = (v: string, max: number) => {
  if (v === "") return "";
  const n = Math.round(Number(v));
  return Number.isNaN(n) ? "" : String(Math.min(max, Math.max(0, n)));
};

export default function ResultsView({
  initialClass,
  classIds,
  subjectIds,
}: {
  initialClass: string;
  /** Limit the pickers to a teacher's classes and subjects. Defaults to everything. */
  classIds?: string[];
  subjectIds?: string[];
}) {
  // Teachers get a limited view; only the admin portal links through to report cards.
  const admin = !classIds;
  const classOptions = classIds ? classes.filter((c) => classIds.includes(c.id)) : classes;
  const subjectOptions = subjectIds ? subjects.filter((s) => subjectIds.includes(s.id)) : subjects;
  const [classId, setClassId] = useState(initialClass);
  const [subjectId, setSubjectId] = useState(subjectOptions[subjectIds ? 0 : 1].id);
  // Edits keyed by class+subject so switching back keeps what was typed.
  const [edits, setEdits] = useState<Record<string, Scores>>({});
  const [toast, setToast] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const key = `${classId}:${subjectId}`;
  const base: Scores = Object.fromEntries(
    sampleResults(classId, subjectId).map((r) => [r.studentId, { classScore: String(r.classScore), examScore: String(r.examScore) }]),
  );
  const scores: Scores = { ...base, ...edits[key] };

  const rows = Object.entries(scores).map(([id, s]) => {
    const complete = s.classScore !== "" && s.examScore !== "";
    const total = Number(s.classScore || 0) + Number(s.examScore || 0);
    return { id, ...s, complete, total, ...gradeFor(total) };
  });
  const ranked = [...rows].filter((r) => r.complete).sort((a, b) => b.total - a.total);
  const position = (id: string) => {
    const r = rows.find((x) => x.id === id)!;
    return r.complete ? ranked.findIndex((x) => x.total === r.total) + 1 : null;
  };
  const avg = ranked.length ? Math.round(ranked.reduce((a, r) => a + r.total, 0) / ranked.length) : 0;
  const passRate = ranked.length ? Math.round((ranked.filter((r) => r.total >= 50).length / ranked.length) * 100) : 0;

  function update(id: string, field: "classScore" | "examScore", value: string) {
    setEdits((prev) => ({
      ...prev,
      [key]: { ...prev[key], [id]: { ...scores[id], [field]: clamp(value, field === "classScore" ? 30 : 70) } },
    }));
  }

  const cellInput =
    "w-20 rounded-lg border border-royal-100 bg-white px-2.5 py-1.5 text-center tabular-nums text-royal-950 outline-none focus:border-royal-500 focus:ring-2 focus:ring-royal-100";

  return (
    <>
      <PageHeader
        title="Results"
        description={`Enter class and exam scores for ${CURRENT_TERM}. Totals, grades and positions update as you type.`}
        actions={
          <>
            <Select label="Class" value={classId} onChange={setClassId} options={classOptions.map((c) => ({ value: c.id, label: c.name }))} />
            <Select label="Subject" value={subjectId} onChange={setSubjectId} options={subjectOptions.map((s) => ({ value: s.id, label: s.name }))} />
            <Button icon="check" onClick={() => setToast("Results saved (preview only)")}>
              Save results
            </Button>
          </>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Class average" value={`${avg}%`} icon="chart" />
        <StatCard label="Scored 50 or above" value={`${passRate}%`} icon="trophy" tone="gold" />
        <StatCard label="Scores entered" value={`${ranked.length}/${rows.length}`} icon="clipboard" tone={ranked.length === rows.length ? "green" : "red"} />
      </div>

      <Card padded={false}>
        <div className="flex flex-col gap-3 border-b border-royal-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-500">Type a score and press Tab to move to the next box.</p>
          <SearchInput value={query} onChange={setQuery} placeholder="Find a learner" />
        </div>
        <Table head={["Student", "Class score /30", "Exam /70", "Total", "Grade", "Position"]}>
          {rows.filter((r) => {
            const q = query.trim().toLowerCase();
            const s = findStudent(r.id)!;
            return !q || `${studentName(s)} ${s.id}`.toLowerCase().includes(q);
          }).map((r) => {
            const s = findStudent(r.id)!;
            const pos = position(r.id);
            return (
              <tr key={r.id}>
                <td className="px-5 py-2.5 font-semibold text-royal-950">
                  {admin ? (
                    <Link href={`/admin/students/${s.id}/report`} className="hover:text-royal-700 hover:underline">
                      {studentName(s)}
                    </Link>
                  ) : (
                    studentName(s)
                  )}
                </td>
                <td className="px-5 py-2.5">
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={30}
                    value={r.classScore}
                    onChange={(e) => update(r.id, "classScore", e.target.value)}
                    aria-label={`Class score for ${studentName(s)}`}
                    className={cellInput}
                  />
                </td>
                <td className="px-5 py-2.5">
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={70}
                    value={r.examScore}
                    onChange={(e) => update(r.id, "examScore", e.target.value)}
                    aria-label={`Exam score for ${studentName(s)}`}
                    className={cellInput}
                  />
                </td>
                <td className="px-5 py-2.5 font-bold tabular-nums text-royal-950">{r.complete ? r.total : "–"}</td>
                <td className="px-5 py-2.5">
                  {r.complete ? (
                    <Badge tone={r.grade <= 3 ? "green" : r.grade <= 6 ? "royal" : "red"}>
                      {r.grade} · {r.remark}
                    </Badge>
                  ) : (
                    <span className="text-slate-400">–</span>
                  )}
                </td>
                <td className="px-5 py-2.5 font-semibold tabular-nums text-slate-700">{pos ? ordinal(pos) : "–"}</td>
              </tr>
            );
          })}
        </Table>
        <p className="border-t border-royal-50 px-5 py-3 text-xs text-slate-500">
          Grades follow the GES 1–9 scale: 80+ is grade 1, below 40 is grade 9. Confirm the bands the school uses before results go to parents.
        </p>
      </Card>

      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
