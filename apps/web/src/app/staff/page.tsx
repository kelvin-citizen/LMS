import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Badge, ButtonLinkSmall, Card, PageHeader, StatCard } from "@/components/admin/ui";
import Icon from "@/components/ui/Icon";
import type { IconName } from "@/types/home";
import { announcements, calendar, classSize, findClass, formatDate, students, subjects } from "@/utils/admin-data";
import { assessmentStatus, formatCountdown, sampleAssessments, sampleBase, sampleSubmissions } from "@/utils/learning-data";
import {
  BREAKS,
  CURRENT_TEACHER_ID,
  CURRENT_WEEK,
  currentTeacher,
  DAY_NAMES,
  DAYS,
  lessonNotes,
  myClassId,
  PERIODS,
  teachingAssignments,
  timetable,
} from "@/utils/staff-data";

export const metadata: Metadata = { title: "Dashboard" };

/** Today in Ghana, or the next school day at weekends. */
function schoolDay(now: Date) {
  const weekday = now.toLocaleDateString("en-GB", { weekday: "short", timeZone: "Africa/Accra" });
  const isSchoolDay = (DAYS as readonly string[]).includes(weekday);
  return { day: (isSchoolDay ? weekday : "Mon") as (typeof DAYS)[number], isToday: isSchoolDay };
}

export default async function StaffDashboard() {
  await connection(); // "today" must be worked out per request, not at build time
  const { day, isToday } = schoolDay(new Date());
  const lessons = timetable.filter((t) => t.day === day).sort((a, b) => a.period - b.period);
  const myClass = myClassId ? findClass(myClassId) : null;
  const roll = students.filter((s) => s.classId === myClassId && s.status === "Active");
  const lowAttendance = roll.filter((s) => s.attendance < 88);
  const avgAttendance = roll.length ? Math.round(roll.reduce((a, s) => a + s.attendance, 0) / roll.length) : 0;
  const returned = lessonNotes.filter((n) => n.status === "Returned");
  const notices = announcements.filter((a) => a.publishedAt && (a.audience === "Staff" || a.audience === "Everyone")).slice(0, 3);
  const base = sampleBase();
  const mine = sampleAssessments(base).filter((a) => a.teacherId === CURRENT_TEACHER_ID);
  const openNow = mine.filter((a) => assessmentStatus(a, base) === "Open").sort((a, b) => a.closesAt.localeCompare(b.closesAt));
  const subs = sampleSubmissions(openNow, base);
  const firstName = currentTeacher.name.replace(/^(Mr|Mrs|Ms|Dr)\.\s+/, "").split(" ")[0];

  const tasks: { icon: IconName; title: string; detail: string; href: string; tone: "red" | "gold" | "royal" }[] = [
    ...(myClass
      ? [{ icon: "clipboard" as const, title: `Take today's register for ${myClass.name}`, detail: "Due by 9:00am", href: "/staff/attendance", tone: "red" as const }]
      : []),
    ...returned.map((n) => ({
      icon: "book" as const,
      title: `Revise lesson plan: ${n.topic}`,
      detail: `Week ${n.week} · ${findClass(n.classId)?.name} · returned by the head teacher`,
      href: "/staff/lesson-plans",
      tone: "gold" as const,
    })),
    {
      icon: "book",
      title: `Write lesson plans for week ${CURRENT_WEEK + 1}`,
      detail: "Submit by Friday",
      href: "/staff/lesson-plans",
      tone: "royal",
    },
    {
      icon: "chart",
      title: "Enter end-of-term scores",
      detail: `${teachingAssignments.length} classes · due Monday 14 December`,
      href: "/staff/results",
      tone: "royal",
    },
  ];
  const toneCls = { red: "bg-rose-50 text-rose-600", gold: "bg-gold-100 text-gold-600", royal: "bg-royal-50 text-royal-700" };

  return (
    <>
      <PageHeader
        title={`Welcome back, ${firstName}`}
        description={`${currentTeacher.name} · ${currentTeacher.subjects.join(", ")}${myClass ? ` · Class teacher, ${myClass.name}` : ""}`}
        actions={
          <>
            <ButtonLinkSmall href="/staff/assessments/new" variant="outline" icon="plus">
              New assignment
            </ButtonLinkSmall>
            <ButtonLinkSmall href="/staff/attendance" icon="clipboard">
              Take register
            </ButtonLinkSmall>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={isToday ? "Lessons today" : `Lessons on ${DAY_NAMES[day]}`} value={lessons.length} icon="clock" />
        <StatCard
          label={myClass ? `${myClass.name} learners` : "Learners taught"}
          value={myClass ? classSize(myClass.id) : teachingAssignments.reduce((a, t) => a + classSize(t.classId), 0)}
          icon="users"
          tone="gold"
        />
        <StatCard label="Class attendance" value={`${avgAttendance}%`} icon="clipboard" tone="green" hint="This term" />
        <StatCard
          label="Lesson plans"
          value={`${lessonNotes.filter((n) => n.status === "Approved").length}/${lessonNotes.length}`}
          icon="book"
          tone={returned.length ? "red" : "royal"}
          hint={returned.length ? `${returned.length} returned for changes` : "Approved"}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card
          title={isToday ? `Today · ${DAY_NAMES[day]}` : `Next school day · ${DAY_NAMES[day]}`}
          padded={false}
          action={<Link href="/staff/timetable" className="text-sm font-semibold text-royal-600 hover:text-royal-800">Full timetable</Link>}
        >
          <ol className="divide-y divide-royal-50">
            {PERIODS.map((p) => {
              const lesson = lessons.find((l) => l.period === p.period);
              return (
                <li key={p.period}>
                  <div className={`flex items-center gap-4 px-5 py-3 ${lesson ? "" : "opacity-60"}`}>
                    <div className="w-20 shrink-0">
                      <p className="text-xs font-bold text-royal-600">Period {p.period}</p>
                      <p className="text-xs text-slate-500">{p.time}</p>
                    </div>
                    {lesson ? (
                      <div className="flex-1 rounded-xl border-l-4 border-royal-600 bg-royal-50/60 px-3 py-2">
                        <p className="text-sm font-semibold text-royal-950">{subjects.find((s) => s.id === lesson.subjectId)?.name}</p>
                        <p className="text-xs text-slate-500">{findClass(lesson.classId)?.name}</p>
                      </div>
                    ) : (
                      <p className="flex-1 text-sm text-slate-400">Free period</p>
                    )}
                  </div>
                  {BREAKS[p.period] && (
                    <p className="bg-slate-50 px-5 py-1.5 text-center text-xs font-semibold uppercase tracking-wider text-slate-400">
                      {BREAKS[p.period].label} · {BREAKS[p.period].time}
                    </p>
                  )}
                </li>
              );
            })}
          </ol>
        </Card>

        <div className="space-y-6 xl:col-span-2">
          <Card
            title="Open for submissions"
            padded={false}
            action={<Link href="/staff/assessments" className="text-sm font-semibold text-royal-600 hover:text-royal-800">All assignments & tests</Link>}
          >
            {openNow.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-slate-500">Nothing is open right now.</p>
            ) : (
              <ul className="divide-y divide-royal-50">
                {openNow.map((a) => {
                  const mineSubs = subs.filter((s) => s.assessmentId === a.id);
                  const done = mineSubs.filter((s) => s.state === "Submitted" || s.state === "Late").length;
                  const left = Date.parse(a.closesAt) - Date.now();
                  return (
                    <li key={a.id}>
                      <Link href={`/staff/assessments/${a.id}`} className="group flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50">
                        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${a.kind === "Test" ? "bg-gold-100 text-gold-600" : "bg-royal-50 text-royal-700"}`}>
                          <Icon name={a.kind === "Test" ? "clock" : "edit"} className="h-5 w-5" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold text-royal-950 group-hover:text-royal-700">{a.title}</span>
                          <span className="block text-sm text-slate-500">
                            {a.kind} · {findClass(a.classId)?.name} · {done}/{mineSubs.length} handed in
                          </span>
                        </span>
                        <Badge tone={left < 3_600_000 ? "red" : "royal"}>Closes in {formatCountdown(left)}</Badge>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Card title="To do" padded={false}>
            <ul className="divide-y divide-royal-50">
              {tasks.map((t) => (
                <li key={t.title}>
                  <Link href={t.href} className="group flex items-center gap-4 px-5 py-4 hover:bg-slate-50">
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${toneCls[t.tone]}`}>
                      <Icon name={t.icon} className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-royal-950 group-hover:text-royal-700">{t.title}</span>
                      <span className="block text-sm text-slate-500">{t.detail}</span>
                    </span>
                    <Icon name="chevron-right" className="h-4 w-4 text-slate-400" />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card
              title={myClass ? `${myClass.name}: needs attention` : "Learners"}
              padded={false}
              action={<Link href="/staff/my-class" className="text-sm font-semibold text-royal-600 hover:text-royal-800">My class</Link>}
            >
              {lowAttendance.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-slate-500">Everyone&apos;s attendance is on track.</p>
              ) : (
                <ul className="divide-y divide-royal-50">
                  {lowAttendance.map((s) => (
                    <li key={s.id} className="flex items-center justify-between gap-3 px-5 py-3">
                      <span className="text-sm font-semibold text-royal-950">
                        {s.firstName} {s.lastName}
                      </span>
                      <Badge tone="red">{s.attendance}% attendance</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card
              title="Notices"
              padded={false}
              action={<Link href="/staff/notices" className="text-sm font-semibold text-royal-600 hover:text-royal-800">All notices</Link>}
            >
              <ul className="divide-y divide-royal-50">
                {notices.map((n) => (
                  <li key={n.id} className="px-5 py-3">
                    <p className="text-sm font-semibold text-royal-950">{n.title}</p>
                    <p className="text-xs text-slate-500">
                      {n.author} · {formatDate(n.publishedAt!, { day: "numeric", month: "short" })}
                    </p>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          <Card title="Coming up" padded={false}>
            <ul className="grid divide-y divide-royal-50 sm:grid-cols-2 sm:divide-y-0">
              {calendar.slice(0, 4).map((ev) => (
                <li key={`${ev.date}-${ev.title}`} className="flex items-center gap-3 px-5 py-3">
                  <div className="w-11 shrink-0 rounded-lg bg-royal-50 py-1 text-center">
                    <p className="text-[10px] font-bold uppercase text-royal-600">{formatDate(ev.date, { month: "short" })}</p>
                    <p className="font-display text-lg font-semibold leading-none text-royal-950">{formatDate(ev.date, { day: "numeric" })}</p>
                  </div>
                  <p className="text-sm font-semibold text-royal-950">{ev.title}</p>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
