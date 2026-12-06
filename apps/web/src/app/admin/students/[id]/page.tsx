import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Avatar, Badge, Button, Card, PageHeader, Progress, statusTone, Table } from "@/components/admin/ui";
import Icon from "@/components/ui/Icon";
import {
  cedis,
  CURRENT_TERM,
  feeBalance,
  findClass,
  findStaff,
  findStudent,
  formatDate,
  gradeFor,
  payments,
  sampleResults,
  studentName,
  subjects,
  termFeeFor,
} from "@/utils/admin-data";

export async function generateMetadata(props: PageProps<"/admin/students/[id]">): Promise<Metadata> {
  const s = findStudent((await props.params).id);
  return { title: s ? studentName(s) : "Student" };
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-0.5 font-semibold text-royal-950">{value}</dd>
    </div>
  );
}

export default async function StudentPage(props: PageProps<"/admin/students/[id]">) {
  const student = findStudent((await props.params).id);
  if (!student) notFound();

  const cls = findClass(student.classId)!;
  const teacher = findStaff(cls.teacherId);
  const due = termFeeFor(student.classId);
  const balance = feeBalance(student);
  const history = payments.filter((p) => p.studentId === student.id);
  const results = subjects.map((sub) => {
    const row = sampleResults(student.classId, sub.id).find((r) => r.studentId === student.id);
    const total = row ? row.classScore + row.examScore : 0;
    return { subject: sub.name, ...row, total, ...gradeFor(total) };
  });
  const average = Math.round(results.reduce((a, r) => a + r.total, 0) / results.length);

  return (
    <>
      <PageHeader
        title={studentName(student)}
        back={{ href: "/admin/students", label: "All students" }}
        actions={
          <>
            <Button variant="outline" icon="file">
              Report card
            </Button>
            <Button icon="edit">Edit details</Button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6">
          <Card>
            <div className="flex items-center gap-4">
              <Avatar name={studentName(student)} size="lg" />
              <div>
                <p className="font-display text-xl font-semibold text-royal-950">{studentName(student)}</p>
                <p className="text-sm text-slate-500">
                  {student.id} · {cls.name}
                </p>
                <div className="mt-2">
                  <Badge tone={statusTone(student.status)}>{student.status}</Badge>
                </div>
              </div>
            </div>
            <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-royal-50 pt-5">
              <Detail label="Date of birth" value={formatDate(student.dateOfBirth)} />
              <Detail label="Gender" value={student.gender} />
              <Detail label="Admitted" value={formatDate(student.admittedOn)} />
              <Detail label="Class teacher" value={teacher?.name ?? "Not assigned"} />
            </dl>
          </Card>

          <Card title="Parent or guardian">
            <p className="font-semibold text-royal-950">{student.guardian}</p>
            <div className="mt-3 space-y-2 text-sm text-slate-600">
              <a href={`tel:${student.guardianPhone.replace(/\s/g, "")}`} className="flex items-center gap-2 hover:text-royal-700">
                <Icon name="phone" className="h-4 w-4 text-slate-400" />
                {student.guardianPhone}
              </a>
              <p className="flex items-center gap-2">
                <Icon name="map-pin" className="h-4 w-4 text-slate-400" />
                North Legon, Accra
              </p>
            </div>
            <Button variant="outline" icon="message" className="mt-5 w-full">
              Message guardian
            </Button>
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <p className="text-sm text-slate-500">Attendance</p>
              <p className="mt-1 font-display text-3xl font-semibold text-royal-950">{student.attendance}%</p>
              <div className="mt-3">
                <Progress value={student.attendance} tone={student.attendance < 88 ? "red" : "green"} />
              </div>
            </Card>
            <Card>
              <p className="text-sm text-slate-500">Term average</p>
              <p className="mt-1 font-display text-3xl font-semibold text-royal-950">{average}%</p>
              <p className="mt-2 text-xs text-slate-500">Grade {gradeFor(average).grade} · {gradeFor(average).remark}</p>
            </Card>
            <Card>
              <p className="text-sm text-slate-500">Fee balance</p>
              <p className={`mt-1 font-display text-3xl font-semibold ${balance ? "text-rose-600" : "text-emerald-600"}`}>
                {cedis(balance)}
              </p>
              <p className="mt-2 text-xs text-slate-500">of {cedis(due)} this term</p>
            </Card>
          </div>

          <Card title={`${CURRENT_TERM} results`} padded={false}>
            <Table head={["Subject", "Class (30)", "Exam (70)", "Total", "Grade"]}>
              {results.map((r) => (
                <tr key={r.subject}>
                  <td className="px-5 py-3 font-semibold text-royal-950">{r.subject}</td>
                  <td className="px-5 py-3 tabular-nums text-slate-700">{r.classScore ?? "–"}</td>
                  <td className="px-5 py-3 tabular-nums text-slate-700">{r.examScore ?? "–"}</td>
                  <td className="px-5 py-3 font-bold tabular-nums text-royal-950">{r.total}</td>
                  <td className="px-5 py-3">
                    <Badge tone={r.grade <= 3 ? "green" : r.grade <= 6 ? "royal" : "red"}>
                      {r.grade} · {r.remark}
                    </Badge>
                  </td>
                </tr>
              ))}
            </Table>
          </Card>

          <Card title="Payment history" padded={false}>
            {history.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-slate-500">No payments recorded this term.</p>
            ) : (
              <Table head={["Date", "Receipt", "Method", "Amount"]}>
                {history.map((p) => (
                  <tr key={p.id}>
                    <td className="px-5 py-3 text-slate-700">{formatDate(p.paidOn)}</td>
                    <td className="px-5 py-3 font-mono text-xs text-slate-600">{p.reference}</td>
                    <td className="px-5 py-3 text-slate-700">{p.method}</td>
                    <td className="px-5 py-3 font-bold tabular-nums text-royal-950">{cedis(p.amount)}</td>
                  </tr>
                ))}
              </Table>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
