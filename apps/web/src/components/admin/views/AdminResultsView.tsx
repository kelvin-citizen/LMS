"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import FormError from "@/components/admin/FormError";
import Toast from "@/components/admin/Toast";
import { Badge, Button, Card, EmptyState, PageHeader, SearchInput, Select, StatCard, Table } from "@/components/admin/ui";
import { useApiAction } from "@/components/admin/useApiAction";
import { resultsService } from "@/services";
import type { GradeBand, ReferenceData, ScoreSheet } from "@/types/api";

// Admin › Results, backed by the API. The staff portal still uses ResultsView (sample data).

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

/** The school's grade for a total, from its grade bands (highest band the total reaches). */
function gradeFor(total: number, bands: GradeBand[]) {
  const band = [...bands].sort((a, b) => b.minTotal - a.minTotal).find((b) => total >= b.minTotal);
  return band ? { grade: band.grade, remark: band.remark } : { grade: null, remark: null };
}

const toScore = (v: string) => (v === "" ? null : Number(v));

export default function AdminResultsView({
  classes,
  subjects,
  termLabel,
  classId,
  subjectId,
  sheet,
}: {
  classes: ReferenceData["classes"];
  subjects: ReferenceData["subjects"];
  termLabel: string;
  classId: string;
  subjectId: string;
  sheet: ScoreSheet | null;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { run, pending, error, toast, setToast } = useApiAction();
  const [confirmRelease, setConfirmRelease] = useState(false);
  const [query, setQuery] = useState("");

  const sheetRows = sheet?.rows ?? [];
  const bands = sheet?.gradeBands ?? [];
  const [scores, setScores] = useState<Scores>(() =>
    Object.fromEntries(
      sheetRows.map((r) => [r.studentId, { classScore: r.classScore === null ? "" : String(r.classScore), examScore: r.examScore === null ? "" : String(r.examScore) }]),
    ),
  );
  const topBand = [...bands].sort((a, b) => b.minTotal - a.minTotal)[0];
  const className = classes.find((c) => c.id === classId)?.name ?? "this class";

  const rows = sheetRows.map((r) => {
    const s = scores[r.studentId] ?? { classScore: "", examScore: "" };
    const complete = s.classScore !== "" && s.examScore !== "";
    const total = Number(s.classScore || 0) + Number(s.examScore || 0);
    return { ...r, ...s, name: `${r.firstName} ${r.lastName}`, complete, total, ...gradeFor(total, bands) };
  });
  const ranked = rows.filter((r) => r.complete).sort((a, b) => b.total - a.total);
  const position = (r: (typeof rows)[number]) => (r.complete ? ranked.findIndex((x) => x.total === r.total) + 1 : null);
  const avg = ranked.length ? Math.round(ranked.reduce((a, r) => a + r.total, 0) / ranked.length) : 0;
  const passRate = ranked.length ? Math.round((ranked.filter((r) => r.total >= 50).length / ranked.length) * 100) : 0;

  function select(next: { class?: string; subject?: string }) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(next)) if (v) params.set(k, v);
    router.replace(`${pathname}?${params}`, { scroll: false });
  }

  function update(id: string, field: "classScore" | "examScore", value: string) {
    setScores((prev) => ({ ...prev, [id]: { ...prev[id], [field]: clamp(value, field === "classScore" ? 30 : 70) } }));
  }

  async function save() {
    if (!sheet) return;
    await run(
      () =>
        resultsService.save({
          classId,
          subjectId,
          termId: sheet.termId,
          rows: rows.map((r) => ({ studentId: r.studentId, classScore: toScore(r.classScore), examScore: toScore(r.examScore) })),
        }),
      { success: "Results saved" },
    );
  }

  async function release() {
    setConfirmRelease(false);
    const result = await run(() => resultsService.release(classId, sheet?.termId), { refresh: false });
    if (result) setToast(`Report cards released to ${result.released} learners in ${className}`);
  }

  const cellInput =
    "w-20 rounded-lg border border-royal-100 bg-white px-2.5 py-1.5 text-center tabular-nums text-royal-950 outline-none focus:border-royal-500 focus:ring-2 focus:ring-royal-100";
  const q = query.trim().toLowerCase();

  return (
    <>
      <PageHeader
        title="Results"
        description={`Enter class and exam scores for ${termLabel}. Totals, grades and positions update as you type.`}
        actions={
          <>
            <Select label="Class" value={classId} onChange={(v) => select({ class: v })} options={classes.map((c) => ({ value: c.id, label: c.name }))} />
            <Select label="Subject" value={subjectId} onChange={(v) => select({ subject: v })} options={subjects.map((s) => ({ value: s.id, label: s.name }))} />
            {confirmRelease ? (
              <>
                <Button variant="ghost" onClick={() => setConfirmRelease(false)}>
                  Cancel
                </Button>
                <Button variant="danger" disabled={pending} onClick={release}>
                  Release and lock {className}
                </Button>
              </>
            ) : (
              <Button variant="outline" disabled={!rows.length || pending} onClick={() => setConfirmRelease(true)}>
                Release report cards
              </Button>
            )}
            <Button icon="check" disabled={!rows.length || pending} onClick={save}>
              {pending ? "Saving…" : "Save results"}
            </Button>
          </>
        }
      />

      {confirmRelease && (
        <p className="mb-6 rounded-xl bg-gold-50 px-4 py-3 text-sm text-royal-900 ring-1 ring-gold-300">
          Learners and parents in {className} will see their report cards, and this term&apos;s results for the class can no longer be changed.
          Save any scores first.
        </p>
      )}
      {error && (
        <div className="mb-6">
          <FormError message={error} />
        </div>
      )}

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Class average" value={`${avg}%`} icon="chart" />
        <StatCard label="Scored 50 or above" value={`${passRate}%`} icon="trophy" tone="gold" />
        <StatCard label="Scores entered" value={`${ranked.length}/${rows.length}`} icon="clipboard" tone={ranked.length === rows.length ? "green" : "red"} />
      </div>

      <Card padded={false}>
        <div className="flex flex-col gap-3 border-b border-royal-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-500">Type a score and press Tab to move to the next box. Leave a box empty while still marking.</p>
          <SearchInput value={query} onChange={setQuery} placeholder="Find a learner" />
        </div>
        {rows.length === 0 ? (
          <EmptyState icon="users" title="No learners">
            {sheet ? "This class has no active learners." : "Add classes and subjects first."}
          </EmptyState>
        ) : (
          <Table head={["Student", "Class score /30", "Exam /70", "Total", "Grade", "Position"]}>
            {rows
              .filter((r) => !q || `${r.name} ${r.admissionNo}`.toLowerCase().includes(q))
              .map((r) => {
                const pos = position(r);
                return (
                  <tr key={r.studentId}>
                    <td className="px-5 py-2.5 font-semibold text-royal-950">
                      <Link href={`/admin/students/${r.studentId}/report`} className="hover:text-royal-700 hover:underline">
                        {r.name}
                      </Link>
                    </td>
                    <td className="px-5 py-2.5">
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={30}
                        value={r.classScore}
                        onChange={(e) => update(r.studentId, "classScore", e.target.value)}
                        aria-label={`Class score for ${r.name}`}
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
                        onChange={(e) => update(r.studentId, "examScore", e.target.value)}
                        aria-label={`Exam score for ${r.name}`}
                        className={cellInput}
                      />
                    </td>
                    <td className="px-5 py-2.5 font-bold tabular-nums text-royal-950">{r.complete ? r.total : "–"}</td>
                    <td className="px-5 py-2.5">
                      {r.complete && r.grade !== null ? (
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
        )}
        <p className="border-t border-royal-50 px-5 py-3 text-xs text-slate-500">
          Grades use the school&apos;s grade bands (Settings).
          {topBand && ` Grade ${topBand.grade} is ${topBand.minTotal} and above.`} Remarks for each
          learner are added on their report card.
        </p>
      </Card>

      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
