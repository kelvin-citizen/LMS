import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Badge, Button, Card, PageHeader, Progress, StatCard, Table } from "@/components/admin/ui";
import { CURRENT_TERM, formatDate, gradeFor, sampleResults, subjects } from "@/utils/admin-data";
import { sampleBase } from "@/utils/learning-data";
import { currentStudent, myWork, subjectName, teacherFor } from "@/utils/student-data";

export const metadata: Metadata = { title: "My results" };

function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

export default async function StudentResultsPage() {
  await connection();
  const base = sampleBase();

  const rows = subjects.map((sub) => {
    const all = sampleResults(currentStudent.classId, sub.id).map((r) => ({ ...r, total: r.classScore + r.examScore }));
    const mine = all.find((r) => r.studentId === currentStudent.id);
    const total = mine?.total ?? 0;
    const position = [...all].sort((a, b) => b.total - a.total).findIndex((r) => r.total === total) + 1;
    return { id: sub.id, name: sub.name, classScore: mine?.classScore, examScore: mine?.examScore, total, position, of: all.length, ...gradeFor(total) };
  });
  const average = Math.round(rows.reduce((a, r) => a + r.total, 0) / rows.length);
  const best = [...rows].sort((a, b) => b.total - a.total)[0];
  const marked = myWork(base).filter((w) => w.submission.returned && w.submission.score !== undefined);

  return (
    <>
      <PageHeader
        title="My results"
        description={`${CURRENT_TERM} scores from your teachers. Class score is out of 30 and exam out of 70.`}
        actions={
          <Button variant="outline" icon="download">
            Download report card
          </Button>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Term average" value={`${average}%`} icon="chart" hint={`Grade ${gradeFor(average).grade} · ${gradeFor(average).remark}`} />
        <StatCard label="Best subject" value={best.name.split(" ")[0]} icon="trophy" tone="gold" hint={`${best.total}%`} />
        <StatCard label="Attendance" value={`${currentStudent.attendance}%`} icon="clipboard" tone="green" hint="This term" />
      </div>

      <Card title="Term report" padded={false}>
        <Table head={["Subject", "Class /30", "Exam /70", "Total", "Grade", "Position"]}>
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="px-5 py-3">
                <span className="block font-semibold text-royal-950">{r.name}</span>
                <span className="block text-xs text-slate-500">{teacherFor(r.id)}</span>
              </td>
              <td className="px-5 py-3 tabular-nums text-slate-700">{r.classScore ?? "–"}</td>
              <td className="px-5 py-3 tabular-nums text-slate-700">{r.examScore ?? "–"}</td>
              <td className="px-5 py-3">
                <span className="flex items-center gap-3">
                  <span className="w-8 font-bold tabular-nums text-royal-950">{r.total}</span>
                  <span className="hidden w-24 sm:block">
                    <Progress value={r.total} tone={r.total >= 70 ? "green" : r.total >= 50 ? "royal" : "red"} />
                  </span>
                </span>
              </td>
              <td className="px-5 py-3">
                <Badge tone={r.grade <= 3 ? "green" : r.grade <= 6 ? "royal" : "red"}>
                  {r.grade} · {r.remark}
                </Badge>
              </td>
              <td className="px-5 py-3 tabular-nums text-slate-700">
                {ordinal(r.position)} of {r.of}
              </td>
            </tr>
          ))}
        </Table>
        <p className="border-t border-royal-50 px-5 py-3 text-xs text-slate-500">Sample results. Final grades appear once your teachers release them.</p>
      </Card>

      <Card title="Marked assignments and tests" padded={false} className="mt-6">
        {marked.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500">No marked work yet.</p>
        ) : (
          <ul className="divide-y divide-royal-50">
            {marked.map(({ assessment: a, submission: s }) => (
              <li key={a.id}>
                <Link href={`/student/assessments/${a.id}`} className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-royal-950">{a.title}</span>
                    <span className="block text-xs text-slate-500">
                      {subjectName(a.subjectId)} · {a.kind} · {formatDate(a.closesAt, { day: "numeric", month: "short" })}
                    </span>
                  </span>
                  <span className="font-display text-lg font-semibold tabular-nums text-royal-950">
                    {s.score}/{a.totalMarks}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
