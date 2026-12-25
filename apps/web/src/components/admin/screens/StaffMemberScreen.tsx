"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { adminQuery, adminQueryOrNull } from "@/components/admin/data/admin-query";
import { Loaded } from "@/components/admin/data/Loaded";
import { DetailSkeleton } from "@/components/admin/data/Skeletons";
import LessonGrid, { LessonBlock } from "@/components/admin/LessonGrid";
import StaffActions from "@/components/admin/StaffActions";
import { Avatar, Badge, Card, PageHeader, statusTone } from "@/components/admin/ui";
import Icon from "@/components/ui/Icon";
import type { Period, StaffDetail, TeacherTimetable } from "@/types/api";
import { formatDay, lessonPlanStatusLabel, roleLabel, staffName } from "@/utils/labels";

const planTone = { draft: "slate", submitted: "royal", approved: "green", returned: "red" } as const;

export default function StaffMemberScreen({ id }: { id: string }) {
  const member = useQuery(adminQuery("staff", "get", id));
  // The timetable needs a current term; without one the profile still shows.
  const week = useQuery(adminQueryOrNull("timetable", "forTeacher", id));
  const reference = useQuery(adminQuery("reference", "get"));

  return (
    <Loaded queries={{ member, week, reference }} fallback={<DetailSkeleton />} notFound="This staff member could not be found.">
      {(d) => <StaffMember member={d.member} week={d.week} periods={d.week?.periods ?? d.reference.periods} />}
    </Loaded>
  );
}

function StaffMember({ member, week, periods }: { member: StaffDetail; week: TeacherTimetable | null; periods: Period[] }) {
  const name = staffName(member);
  const lessons = week?.slots ?? [];

  return (
    <>
      <title>{`${name} · Admin | Child Time Preparatory`}</title>
      <PageHeader
        title={name}
        description={roleLabel[member.role]}
        back={{ href: "/admin/staff", label: "All staff" }}
        actions={<StaffActions member={member} />}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6">
          <Card>
            <div className="flex items-center gap-4">
              <Avatar name={name} size="lg" />
              <div>
                <p className="font-display text-xl font-semibold text-royal-950">{name}</p>
                <p className="text-sm text-slate-500">
                  {roleLabel[member.role]} · {member.staffNo}
                </p>
              </div>
            </div>
            <dl className="mt-6 space-y-4 border-t border-royal-50 pt-5 text-sm">
              <div>
                <dt className="text-slate-500">Email</dt>
                <dd>
                  <a href={`mailto:${member.email}`} className="font-semibold text-royal-950 hover:text-royal-700">
                    {member.email}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Phone</dt>
                <dd>
                  <a href={`tel:${member.phone.replace(/\s/g, "")}`} className="font-semibold text-royal-950 hover:text-royal-700">
                    {member.phone}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Joined</dt>
                <dd className="font-semibold text-royal-950">{formatDay(member.joinedOn)}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Last signed in</dt>
                <dd className="font-semibold text-royal-950">
                  {member.lastSignInAt ? formatDay(member.lastSignInAt) : member.accountStatus === "invited" ? "Has not set a password yet" : "Never"}
                </dd>
              </div>
              {!member.active && member.pausedReason && (
                <div>
                  <dt className="text-slate-500">Why access is paused</dt>
                  <dd className="font-semibold text-royal-950">{member.pausedReason}</dd>
                </div>
              )}
              <div>
                <dt className="text-slate-500">Subjects</dt>
                <dd className="mt-1 flex flex-wrap gap-1.5">
                  {member.specialisms.length ? member.specialisms.map((s) => <Badge key={s}>{s}</Badge>) : <span className="text-slate-500">None</span>}
                </dd>
              </div>
            </dl>
          </Card>

          <Card title="Class teacher for" padded={false}>
            {member.classTeacherOf.length === 0 ? (
              <p className="px-5 py-6 text-sm text-slate-500">Not a class teacher.</p>
            ) : (
              <ul className="divide-y divide-royal-50">
                {member.classTeacherOf.map((c) => (
                  <li key={c.id}>
                    <Link href={`/admin/classes/${c.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-slate-50">
                      <span className="font-semibold text-royal-950">{c.name}</span>
                      <Icon name="chevron-right" className="h-4 w-4 text-slate-500" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Teaches" padded={false}>
            {member.teaching.length === 0 ? (
              <p className="px-5 py-6 text-sm text-slate-500">Not a subject teacher for any class.</p>
            ) : (
              <ul className="divide-y divide-royal-50">
                {member.teaching.map((t) => (
                  <li key={`${t.classId}-${t.subjectId}`}>
                    <Link href={`/admin/classes/${t.classId}`} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm hover:bg-slate-50">
                      <span className="font-semibold text-royal-950">{t.className}</span>
                      <span className="text-slate-600">{t.subject}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card
            title="Lesson plans"
            padded={false}
            action={
              <Link href="/admin/lesson-plans" className="text-sm font-semibold text-royal-600 hover:text-royal-800">
                Review
              </Link>
            }
          >
            {member.lessonPlans.length === 0 ? (
              <p className="px-5 py-6 text-sm text-slate-500">No lesson plans submitted.</p>
            ) : (
              <ul className="divide-y divide-royal-50">
                {member.lessonPlans.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 px-5 py-3">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-royal-950">{p.topic || "Untitled"}</span>
                      <span className="block text-xs text-slate-500">
                        Week {p.week} · {p.className} {p.subject}
                      </span>
                    </span>
                    <Badge tone={planTone[p.status] ?? statusTone(lessonPlanStatusLabel[p.status])}>{lessonPlanStatusLabel[p.status]}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="lg:col-span-2">
          <h2 className="mb-3 font-bold text-royal-950">
            Teaching timetable · {lessons.length} lesson{lessons.length === 1 ? "" : "s"} a week
          </h2>
          {!week ? (
            <Card>
              <p className="text-sm text-slate-500">No current term is set, so there is no timetable to show. Set one in Settings.</p>
            </Card>
          ) : lessons.length === 0 ? (
            <Card>
              <p className="text-sm text-slate-500">No lessons on the timetable. Office and support staff do not teach.</p>
            </Card>
          ) : (
            <LessonGrid
              periods={periods}
              cell={(day, period) => {
                const slot = lessons.find((l) => l.day === day && l.period === period);
                return slot ? <LessonBlock title={slot.className} subtitle={slot.subject} colour="border-gold-500 bg-gold-50 text-royal-950" /> : null;
              }}
            />
          )}
        </div>
      </div>
    </>
  );
}
