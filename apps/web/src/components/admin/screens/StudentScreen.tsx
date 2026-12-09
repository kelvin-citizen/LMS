"use client";

import { useQuery } from "@tanstack/react-query";
import { adminQuery } from "@/components/admin/data/admin-query";
import { Loaded } from "@/components/admin/data/Loaded";
import { DetailSkeleton } from "@/components/admin/data/Skeletons";
import Link from "next/link";
import { Avatar, Badge, ButtonLinkSmall, Card, EmptyState, PageHeader, Progress, statusTone, Table } from "@/components/admin/ui";
import Icon from "@/components/ui/Icon";
import { formatPesewas } from "@/services";
import { formatDay, genderLabel, paymentMethodLabel, studentStatusLabel } from "@/utils/labels";

import type { StudentDetail } from "@/types/api";

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-0.5 font-semibold text-royal-950">{value}</dd>
    </div>
  );
}

export default function StudentScreen({ id }: { id: string }) {
  const student = useQuery(adminQuery("students", "get", id));
  return (
    <Loaded queries={{ student }} fallback={<DetailSkeleton />} notFound="This learner could not be found.">
      {(d) => <Student student={d.student} />}
    </Loaded>
  );
}

function Student({ student }: { student: StudentDetail }) {
  const name = `${student.firstName} ${student.lastName}`;
  const status = studentStatusLabel[student.status];
  const guardian = student.guardians.find((g) => g.isPrimary) ?? student.guardians[0];
  const otherGuardians = student.guardians.filter((g) => g !== guardian);
  const attendance = student.attendance?.percent ?? null;
  const fees = student.fees;
  const history = student.payments;

  return (
    <>
      <title>{`${name} · Admin | Child Time Preparatory`}</title>
      <PageHeader
        title={name}
        back={{ href: "/admin/students", label: "All students" }}
        actions={
          <>
            <ButtonLinkSmall href={`/admin/students/${student.id}/report`} variant="outline" icon="file">
              Report card
            </ButtonLinkSmall>
            <ButtonLinkSmall href={`/admin/students/${student.id}/edit`} icon="edit">
              Edit details
            </ButtonLinkSmall>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6">
          <Card>
            <div className="flex items-center gap-4">
              <Avatar name={name} size="lg" />
              <div>
                <p className="font-display text-xl font-semibold text-royal-950">{name}</p>
                <p className="text-sm text-slate-500">
                  {student.admissionNo}
                  {student.class?.name ? ` · ${student.class.name}` : ""}
                </p>
                <div className="mt-2">
                  <Badge tone={statusTone(status)}>{status}</Badge>
                </div>
              </div>
            </div>
            <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-royal-50 pt-5">
              <Detail label="Date of birth" value={formatDay(student.dateOfBirth)} />
              <Detail label="Gender" value={genderLabel[student.gender]} />
              <Detail label="Admitted" value={formatDay(student.admittedOn)} />
              <Detail label="Class teacher" value={student.classTeacher?.name ?? "Not assigned"} />
              {student.status !== "active" && (
                <>
                  <Detail label="Left on" value={formatDay(student.leftOn)} />
                  <Detail label="Note" value={student.statusNote ?? "—"} />
                </>
              )}
              {student.medicalNotes && (
                <div className="col-span-2">
                  <Detail label="Medical notes" value={student.medicalNotes} />
                </div>
              )}
              {student.class && (
                <div className="col-span-2">
                  <Link href={`/admin/classes/${student.class.id}`} className="text-sm font-semibold text-royal-600 hover:text-royal-800">
                    View {student.class.name} class
                  </Link>
                </div>
              )}
            </dl>
          </Card>

          <Card title="Parent or guardian">
            {guardian ? (
              <>
                <p className="font-semibold text-royal-950">{[guardian.title, guardian.fullName].filter(Boolean).join(" ")}</p>
                <p className="text-xs text-slate-500">{guardian.relationship}</p>
                <div className="mt-3 space-y-2 text-sm text-slate-600">
                  <a href={`tel:${guardian.phone.replace(/\s/g, "")}`} className="flex items-center gap-2 hover:text-royal-700">
                    <Icon name="phone" className="h-4 w-4 text-slate-400" />
                    {guardian.phone}
                  </a>
                  {guardian.email && (
                    <a href={`mailto:${guardian.email}`} className="flex items-center gap-2 hover:text-royal-700">
                      <Icon name="mail" className="h-4 w-4 text-slate-400" />
                      {guardian.email}
                    </a>
                  )}
                  {guardian.address && (
                    <p className="flex items-center gap-2">
                      <Icon name="map-pin" className="h-4 w-4 text-slate-400" />
                      {guardian.address}
                    </p>
                  )}
                  {guardian.secondContact && <p className="text-xs text-slate-500">Second contact: {guardian.secondContact}</p>}
                </div>
                {otherGuardians.map((g) => (
                  <p key={g.id} className="mt-4 border-t border-royal-50 pt-3 text-sm text-slate-600">
                    <span className="font-semibold text-royal-950">{[g.title, g.fullName].filter(Boolean).join(" ")}</span> · {g.relationship} · {g.phone}
                  </p>
                ))}
                <Link
                  href={`/admin/messages/new?student=${student.id}`}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-royal-900 ring-1 ring-inset ring-royal-200 transition hover:bg-royal-50"
                >
                  <Icon name="message" className="h-4 w-4" />
                  Message guardian
                </Link>
              </>
            ) : (
              <p className="text-sm text-slate-500">No guardian on record.</p>
            )}
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <p className="text-sm text-slate-500">Attendance</p>
              <p className="mt-1 font-display text-3xl font-semibold text-royal-950">{attendance === null ? "—" : `${attendance}%`}</p>
              {student.attendance && (
                <>
                  <div className="mt-3">
                    <Progress value={attendance ?? 0} tone={(attendance ?? 0) < 88 ? "red" : "green"} />
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    {student.attendance.daysPresent} of {student.attendance.daysMarked} days
                  </p>
                </>
              )}
            </Card>
            <Card>
              <p className="text-sm text-slate-500">Term average</p>
              <p className="mt-1 font-display text-3xl font-semibold text-royal-950">{student.average === null ? "—" : `${student.average}%`}</p>
              <p className="mt-2 text-xs text-slate-500">{student.average === null ? "No results entered yet" : `${student.term.label}`}</p>
            </Card>
            <Card>
              <p className="text-sm text-slate-500">Fee balance</p>
              {fees ? (
                <>
                  <p className={`mt-1 font-display text-3xl font-semibold ${fees.balancePesewas > 0 ? "text-rose-600" : "text-emerald-600"}`}>
                    {formatPesewas(fees.balancePesewas)}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">of {formatPesewas(fees.duePesewas)} this term</p>
                  {fees.balancePesewas > 0 && student.status === "active" && (
                    <Link href={`/admin/fees?student=${student.id}`} className="mt-2 inline-block text-sm font-semibold text-royal-600 hover:text-royal-800">
                      Record payment
                    </Link>
                  )}
                </>
              ) : (
                <p className="mt-1 text-sm text-slate-500">No fee set for this term.</p>
              )}
            </Card>
          </div>

          <Card
            title={`${student.term.label} results`}
            padded={false}
            action={
              <Link href={`/admin/students/${student.id}/report`} className="text-sm font-semibold text-royal-600 hover:text-royal-800">
                Report card
              </Link>
            }
          >
            {student.results.length === 0 ? (
              <EmptyState icon="chart" title="No results yet">Scores for this term show here once teachers enter them.</EmptyState>
            ) : (
            <Table head={["Subject", "Class (30)", "Exam (70)", "Total", "Grade"]}>
              {student.results.map((r) => (
                <tr key={r.subjectId}>
                  <td className="px-5 py-3 font-semibold text-royal-950">{r.subject}</td>
                  <td className="px-5 py-3 tabular-nums text-slate-700">{r.classScore ?? "–"}</td>
                  <td className="px-5 py-3 tabular-nums text-slate-700">{r.examScore ?? "–"}</td>
                  <td className="px-5 py-3 font-bold tabular-nums text-royal-950">{r.total ?? "–"}</td>
                  <td className="px-5 py-3">
                    {r.grade === null ? (
                      <span className="text-slate-400">–</span>
                    ) : (
                      <Badge tone={r.grade <= 3 ? "green" : r.grade <= 6 ? "royal" : "red"}>
                        {r.grade}
                        {r.remark ? ` · ${r.remark}` : ""}
                      </Badge>
                    )}
                  </td>
                </tr>
              ))}
            </Table>
            )}
          </Card>

          <Card title="Payment history" padded={false}>
            {history.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-slate-500">No payments recorded.</p>
            ) : (
              <Table head={["Date", "Receipt", "Method", "Amount"]}>
                {history.map((p) => (
                  <tr key={p.id} className={p.voidedAt ? "opacity-60" : undefined}>
                    <td className="px-5 py-3 text-slate-700">{formatDay(p.paidOn)}</td>
                    <td className="px-5 py-3">
                      <Link href={`/admin/fees/receipts/${p.id}`} className="font-mono text-xs font-semibold text-royal-700 hover:underline">
                        {p.receiptNo}
                      </Link>
                      {p.voidedAt && (
                        <span className="ml-2">
                          <Badge tone="red">Void</Badge>
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-slate-700">{paymentMethodLabel[p.method]}</td>
                    <td className={`px-5 py-3 font-bold tabular-nums text-royal-950 ${p.voidedAt ? "line-through" : ""}`}>
                      {formatPesewas(p.amountPesewas)}
                    </td>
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
