"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import ClassFormButton from "@/components/admin/ClassFormButton";
import ClassRoster from "@/components/admin/ClassRoster";
import { useCan } from "@/components/admin/data/AdminProviders";
import { adminQuery, adminQueryOrNull } from "@/components/admin/data/admin-query";
import { Loaded } from "@/components/admin/data/Loaded";
import { DetailSkeleton } from "@/components/admin/data/Skeletons";
import LessonGrid, { LessonBlock } from "@/components/admin/LessonGrid";
import SubjectTeachersCard from "@/components/admin/SubjectTeachersCard";
import { Avatar, Badge, ButtonLinkSmall, Card, PageHeader, StatCard } from "@/components/admin/ui";
import Icon from "@/components/ui/Icon";
import { formatPesewas } from "@/services";
import type { ClassDetail, FeeSchedule, ReferenceData } from "@/types/api";
import { formatDay, schoolLevelLabel } from "@/utils/labels";

export default function ClassScreen({ id }: { id: string }) {
  const canSeeFees = useCan("fees");
  const cls = useQuery(adminQuery("classes", "get", id));
  const reference = useQuery(adminQuery("reference", "get"));
  const schedule = useQuery({ ...adminQueryOrNull("fees", "schedule"), enabled: canSeeFees });
  // The class teacher's phone number comes from their staff record.
  const teacherId = cls.data?.classTeacher?.id ?? "";
  const teacher = useQuery({ ...adminQueryOrNull("staff", "get", teacherId), enabled: !!teacherId });

  return (
    <Loaded queries={{ cls, reference }} fallback={<DetailSkeleton />} notFound="This class could not be found.">
      {(d) => (
        <ClassPage
          cls={d.cls}
          reference={d.reference}
          canSeeFees={canSeeFees}
          schedule={schedule.data ?? null}
          teacherPhone={teacher.data?.phone}
        />
      )}
    </Loaded>
  );
}

function ClassPage({
  cls,
  reference,
  canSeeFees,
  schedule,
  teacherPhone,
}: {
  cls: ClassDetail;
  reference: ReferenceData;
  canSeeFees: boolean;
  schedule: FeeSchedule | null;
  teacherPhone: string | undefined;
}) {
  const roster = cls.students;
  const girls = roster.filter((s) => s.gender === "female").length;
  const marked = roster.filter((s) => s.attendancePercent !== null);
  const attendance = marked.length ? Math.round(marked.reduce((a, s) => a + (s.attendancePercent ?? 0), 0) / marked.length) : null;
  const owed = roster.reduce((a, s) => a + Math.max(0, s.balancePesewas ?? 0), 0);
  const owing = roster.filter((s) => (s.balancePesewas ?? 0) > 0).length;
  const termFee = schedule?.amounts.find((a) => a.level === cls.level)?.amountPesewas;

  return (
    <>
      <title>{`${cls.name} · Admin | Child Time Preparatory`}</title>
      <PageHeader
        title={cls.name}
        description={`${schoolLevelLabel[cls.level]} · ${cls.room} · ${roster.length} of ${cls.capacity} places filled`}
        back={{ href: "/admin/classes", label: "All classes" }}
        actions={
          <>
            {cls.archivedAt && <Badge>Archived {formatDay(cls.archivedAt)}</Badge>}
            <ButtonLinkSmall href={`/admin/messages/new?class=${cls.id}`} variant="outline" icon="message">
              Message parents
            </ButtonLinkSmall>
            <ClassFormButton cls={cls} staff={reference.staff} label="Edit class" icon="edit" variant="outline" />
            {!cls.archivedAt && (
              <ButtonLinkSmall href={`/admin/students?class=${cls.id}&new=1`} icon="plus">
                Add learner
              </ButtonLinkSmall>
            )}
          </>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Learners" value={roster.length} icon="users" hint={`${girls} girls · ${roster.length - girls} boys`} />
        <StatCard label="Attendance" value={attendance === null ? "—" : `${attendance}%`} icon="clipboard" tone="green" hint="Average this term" />
        {canSeeFees && (
          <StatCard
            label="Fees outstanding"
            value={formatPesewas(owed)}
            icon="wallet"
            tone={owed ? "red" : "green"}
            hint={`${owing} learner${owing === 1 ? "" : "s"}${termFee !== undefined ? ` · ${formatPesewas(termFee)} per term` : ""}`}
          />
        )}
        <StatCard label="Free places" value={Math.max(0, cls.capacity - roster.length)} icon="graduation" tone="gold" />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <ClassRoster roster={roster} />
          <section>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="font-bold text-royal-950">Timetable</h2>
              <Link href={`/admin/timetable?class=${cls.id}`} className="text-sm font-semibold text-royal-600 hover:text-royal-800">
                Edit timetable
              </Link>
            </div>
            <LessonGrid
              periods={reference.periods}
              cell={(day, period) => {
                const slot = cls.timetable.find((l) => l.day === day && l.period === period);
                return slot ? <LessonBlock title={slot.subject} subtitle={slot.teacher ?? "No teacher"} colour="border-royal-600 bg-royal-50 text-royal-900" /> : null;
              }}
            />
          </section>
        </div>

        <div className="space-y-6">
          <Card title="Class teacher">
            {cls.classTeacher ? (
              <Link href={`/admin/staff/${cls.classTeacher.id}`} className="flex items-center gap-3 hover:text-royal-700">
                <Avatar name={cls.classTeacher.name} />
                <span>
                  <span className="block font-semibold text-royal-950">{cls.classTeacher.name}</span>
                  {teacherPhone && <span className="block text-sm text-slate-500">{teacherPhone}</span>}
                </span>
              </Link>
            ) : (
              <p className="text-sm text-slate-500">Not assigned. Use Edit class to choose one.</p>
            )}
          </Card>

          <Card title="Quick links" padded={false}>
            <ul className="divide-y divide-royal-50 text-sm font-semibold">
              {[
                { href: `/admin/attendance?class=${cls.id}`, label: "Take the register", icon: "clipboard" as const },
                { href: `/admin/results?class=${cls.id}`, label: "Enter results", icon: "chart" as const },
                { href: `/admin/timetable?class=${cls.id}`, label: "Edit timetable", icon: "calendar" as const },
                { href: `/admin/fees`, label: "Fees and payments", icon: "wallet" as const },
              ].map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="flex items-center gap-3 px-5 py-3 text-royal-900 hover:bg-slate-50">
                    <Icon name={l.icon} className="h-4 w-4 text-royal-600" />
                    <span className="flex-1">{l.label}</span>
                    <Icon name="chevron-right" className="h-4 w-4 text-slate-300" />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>

          <SubjectTeachersCard classId={cls.id} className={cls.name} current={cls.subjects} subjects={reference.subjects} staff={reference.staff} />
        </div>
      </div>
    </>
  );
}
