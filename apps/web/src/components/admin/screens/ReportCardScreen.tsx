"use client";

import { useQuery } from "@tanstack/react-query";
import { adminQuery } from "@/components/admin/data/admin-query";
import { Loaded } from "@/components/admin/data/Loaded";
import { DetailSkeleton } from "@/components/admin/data/Skeletons";
import Image from "next/image";
import PrintButton from "@/components/admin/PrintButton";
import ReportRemarksForm from "@/components/admin/ReportRemarksForm";
import { ButtonLinkSmall, PageHeader } from "@/components/admin/ui";
import { formatDay, termNameLabel } from "@/utils/labels";

import type { ReferenceData, ReportCard } from "@/types/api";

function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

export default function ReportCardScreen({ id }: { id: string }) {
  const report = useQuery(adminQuery("results", "reportCard", id));
  const reference = useQuery(adminQuery("reference", "get"));
  return (
    <Loaded queries={{ report, reference }} fallback={<DetailSkeleton />} notFound="This learner's report card could not be found.">
      {(d) => <Report report={d.report} reference={d.reference} />}
    </Loaded>
  );
}

function Report({ report, reference }: { report: ReportCard; reference: ReferenceData }) {
  const { student, term, school, remarks, attendance } = report;
  const name = `${student.firstName} ${student.lastName}`;
  const termLabel = `${termNameLabel[term.name]}, ${term.year}`;
  const promotedTo = remarks?.promotedToClassId ? reference.classes.find((c) => c.id === remarks.promotedToClassId)?.name : null;

  return (
    <>
      <title>{`Report card · ${name} · Admin | Child Time Preparatory`}</title>
      <div className="print:hidden">
        <PageHeader
          title="Report card"
          description={remarks?.releasedAt ? `Released to the family on ${formatDay(remarks.releasedAt)}.` : "Not yet released. Check the details, then print or save as PDF."}
          back={{ href: `/admin/students/${student.id}`, label: name }}
          actions={
            <>
              {student.classId && (
                <ButtonLinkSmall href={`/admin/results?class=${student.classId}`} variant="outline" icon="edit">
                  Edit scores
                </ButtonLinkSmall>
              )}
              <PrintButton label="Print report card" />
            </>
          }
        />
      </div>

      <ReportRemarksForm
        studentId={student.id}
        termId={term.id}
        remarks={remarks}
        classes={reference.classes.map((c) => ({ id: c.id, name: c.name }))}
      />

      <article className="mx-auto max-w-3xl rounded-2xl bg-white p-8 ring-1 ring-royal-100/80 print:max-w-none print:p-0 print:ring-0">
        <header className="flex flex-col items-center border-b-2 border-royal-900 pb-5 text-center">
          <Image src="/childtime-crest.svg" alt="" width={48} height={58} className="h-14 w-auto" />
          <p className="mt-2 font-display text-2xl font-semibold text-royal-950">{school.schoolName}</p>
          {school.motto && <p className="text-xs italic text-slate-500">{school.motto}</p>}
          <p className="mt-3 text-sm font-bold uppercase tracking-[0.2em] text-gold-600">Terminal report · {termLabel}</p>
        </header>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-2 py-5 text-sm sm:grid-cols-4">
          {[
            ["Name", name],
            ["Admission no.", student.admissionNo],
            ["Class", student.className ?? "—"],
            ["No. on roll", String(report.classSize)],
            ["Attendance", attendance ? `${attendance.daysPresent} of ${attendance.daysMarked} days` : "—"],
            ["Average", report.average === null ? "—" : `${report.average}%`],
            ["Overall position", report.overallPosition ? `${ordinal(report.overallPosition)} of ${report.classSize}` : "—"],
            ["Term ends", formatDay(term.endsOn)],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-xs text-slate-500">{k}</dt>
              <dd className="font-semibold text-royal-950">{v}</dd>
            </div>
          ))}
        </dl>

        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-royal-950 text-left text-xs uppercase tracking-wider text-white">
              <th className="px-3 py-2">Subject</th>
              <th className="px-3 py-2 text-center">Class /30</th>
              <th className="px-3 py-2 text-center">Exam /70</th>
              <th className="px-3 py-2 text-center">Total</th>
              <th className="px-3 py-2 text-center">Grade</th>
              <th className="px-3 py-2 text-center">Position</th>
            </tr>
          </thead>
          <tbody>
            {report.subjects.length === 0 && (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-sm text-slate-500">
                  No scores have been entered for this term yet.
                </td>
              </tr>
            )}
            {report.subjects.map((r) => (
              <tr key={r.subject} className="border-b border-royal-50">
                <td className="px-3 py-2 font-semibold text-royal-950">{r.subject}</td>
                <td className="px-3 py-2 text-center tabular-nums">{r.classScore ?? "–"}</td>
                <td className="px-3 py-2 text-center tabular-nums">{r.examScore ?? "–"}</td>
                <td className="px-3 py-2 text-center font-bold tabular-nums">{r.total ?? "–"}</td>
                <td className="px-3 py-2 text-center">
                  {r.grade ?? "–"} {r.remark && <span className="text-xs text-slate-500">({r.remark})</span>}
                </td>
                <td className="px-3 py-2 text-center tabular-nums">{r.position ? ordinal(r.position) : "–"}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td className="px-3 py-2 font-bold text-royal-950">Total</td>
              <td colSpan={2} />
              <td className="px-3 py-2 text-center font-bold tabular-nums">{report.totalScore}</td>
              <td colSpan={2} />
            </tr>
          </tfoot>
        </table>

        <section className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-4 print:bg-white print:ring-1 print:ring-slate-200">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Class teacher&apos;s remarks</p>
            <p className="mt-1 text-royal-950">{remarks?.classTeacherRemark ?? "—"}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-4 print:bg-white print:ring-1 print:ring-slate-200">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Head teacher&apos;s remarks</p>
            <p className="mt-1 text-royal-950">{remarks?.headTeacherRemark ?? "—"}</p>
            {promotedTo && <p className="mt-3 text-xs font-semibold text-royal-900">Promoted to {promotedTo}</p>}
          </div>
        </section>

        <footer className="mt-6 flex flex-wrap items-end justify-between gap-6 border-t border-royal-100 pt-5 text-xs text-slate-500">
          <p>
            Next term begins:{" "}
            <span className="font-semibold text-royal-950">{remarks?.nextTermBegins ? formatDay(remarks.nextTermBegins) : "date to be announced"}</span>
            <br />
            Grades: 1 Highest · 2 Higher · 3 High · 4 High average · 5 Average · 6 Low average · 7 Low · 8 Lower · 9 Lowest
            {school.reportCardFooter && (
              <>
                <br />
                {school.reportCardFooter}
              </>
            )}
          </p>
          <div className="text-center">
            <div className="mb-1 h-8 w-40 border-b border-slate-300" />
            Head teacher&apos;s signature
          </div>
        </footer>
      </article>
    </>
  );
}
