import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Badge, ButtonLinkSmall, Card, PageHeader } from "@/components/admin/ui";
import Icon from "@/components/ui/Icon";
import { announcements, calendar, formatDate } from "@/utils/admin-data";
import { assessmentStatus, bucketFor, formatCountdown, sampleBase, sampleWeeklyNotes } from "@/utils/learning-data";
import { BREAKS, CURRENT_WEEK, DAY_NAMES, DAYS, PERIODS } from "@/utils/staff-data";
import { classTeacher, classTimetable, currentStudent, myWork, studentClass, subjectName, teacherFor } from "@/utils/student-data";

export const metadata: Metadata = { title: "Home" };

export default async function StudentHome() {
  await connection(); // due dates and today's lessons depend on the current time
  const base = sampleBase();
  const now = Date.now();
  const weekday = new Date(now).toLocaleDateString("en-GB", { weekday: "short", timeZone: "Africa/Accra" });
  const isSchoolDay = (DAYS as readonly string[]).includes(weekday);
  const day = (isSchoolDay ? weekday : "Mon") as (typeof DAYS)[number];
  const lessons = classTimetable.filter((t) => t.day === day);

  const work = myWork(base);
  const todo = work
    .filter((w) => bucketFor(w.assessment, w.submission, now) === "To do")
    .sort((a, b) => a.assessment.closesAt.localeCompare(b.assessment.closesAt));
  const comingUp = work.filter((w) => bucketFor(w.assessment, w.submission, now) === "Coming up");
  const recentMarks = work.filter((w) => w.submission.returned && w.submission.score !== undefined).slice(0, 3);
  const notes = sampleWeeklyNotes().filter((n) => n.published && n.classId === currentStudent.classId && n.week === CURRENT_WEEK);
  const notices = announcements.filter((a) => a.publishedAt && (a.audience === "Everyone" || a.audience === "JHS")).slice(0, 2);

  return (
    <>
      <PageHeader
        title={`Hello, ${currentStudent.firstName}`}
        description={`${studentClass.name} · Class teacher: ${classTeacher?.name ?? "to be assigned"}`}
        actions={
          <ButtonLinkSmall href="/student/assessments" icon="edit">
            My work
          </ButtonLinkSmall>
        }
      />

      {todo[0] && (
        <Link
          href={`/student/assessments/${todo[0].assessment.id}`}
          className="group mb-6 flex flex-col gap-4 overflow-hidden rounded-2xl bg-royal-950 p-6 text-white sm:flex-row sm:items-center"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gold-400 text-royal-950">
            <Icon name={todo[0].assessment.kind === "Test" ? "clock" : "edit"} className="h-6 w-6" />
          </span>
          <div className="flex-1">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold-300">Due next · {subjectName(todo[0].assessment.subjectId)}</p>
            <p className="mt-1 font-display text-2xl font-semibold">{todo[0].assessment.title}</p>
            <p className="mt-1 text-sm text-royal-100/80">
              {assessmentStatus(todo[0].assessment, now) === "Open"
                ? `Closes in ${formatCountdown(Date.parse(todo[0].assessment.closesAt) - now)}`
                : "Overdue · late work accepted"}
              {todo[0].assessment.durationMinutes ? ` · ${todo[0].assessment.durationMinutes}-minute test` : ""}
            </p>
          </div>
          <span className="inline-flex items-center gap-2 self-start rounded-xl bg-gold-400 px-5 py-3 font-bold text-royal-950 transition group-hover:bg-gold-300 sm:self-center">
            {todo[0].assessment.kind === "Test" ? "Start test" : "Open"}
            <Icon name="arrow-right" className="h-4 w-4" />
          </span>
        </Link>
      )}

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card
            title={`To do · ${todo.length}`}
            padded={false}
            action={<Link href="/student/assessments" className="text-sm font-semibold text-royal-600 hover:text-royal-800">See all</Link>}
          >
            {todo.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-slate-500">You&apos;re all caught up.</p>
            ) : (
              <ul className="divide-y divide-royal-50">
                {todo.map(({ assessment: a }) => {
                  const left = Date.parse(a.closesAt) - now;
                  return (
                    <li key={a.id}>
                      <Link href={`/student/assessments/${a.id}`} className="group flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50">
                        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${a.kind === "Test" ? "bg-gold-100 text-gold-600" : "bg-royal-50 text-royal-700"}`}>
                          <Icon name={a.kind === "Test" ? "clock" : "edit"} className="h-5 w-5" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold text-royal-950 group-hover:text-royal-700">{a.title}</span>
                          <span className="block text-sm text-slate-500">
                            {subjectName(a.subjectId)} · {a.kind}
                          </span>
                        </span>
                        {left > 0 ? (
                          <Badge tone={left < 3_600_000 * 6 ? "red" : "royal"}>{formatCountdown(left)} left</Badge>
                        ) : (
                          <Badge tone="gold">Overdue</Badge>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
            {comingUp.length > 0 && (
              <p className="border-t border-royal-50 px-5 py-3 text-sm text-slate-500">
                Coming up: {comingUp.map((w) => `${w.assessment.title} (opens ${formatDate(w.assessment.opensAt, { weekday: "short", day: "numeric", month: "short" })})`).join(", ")}
              </p>
            )}
          </Card>

          <Card
            title={`This week's notes · week ${CURRENT_WEEK}`}
            padded={false}
            action={<Link href="/student/notes" className="text-sm font-semibold text-royal-600 hover:text-royal-800">All notes</Link>}
          >
            <ul className="grid gap-px bg-royal-50 sm:grid-cols-2">
              {notes.map((n) => (
                <li key={n.id} className="bg-white">
                  <Link href={`/student/notes/${n.id}`} className="group block h-full px-5 py-4 hover:bg-slate-50">
                    <p className="text-xs font-bold uppercase tracking-wider text-royal-600">{subjectName(n.subjectId)}</p>
                    <p className="mt-1 font-semibold text-royal-950 group-hover:text-royal-700">{n.title}</p>
                    <p className="mt-1 line-clamp-2 text-sm text-slate-500">{n.summary}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card title="Recent marks" padded={false} action={<Link href="/student/results" className="text-sm font-semibold text-royal-600 hover:text-royal-800">My results</Link>}>
              <ul className="divide-y divide-royal-50">
                {recentMarks.map(({ assessment: a, submission: s }) => (
                  <li key={a.id} className="flex items-center gap-3 px-5 py-3">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-royal-950">{a.title}</span>
                      <span className="block text-xs text-slate-500">{subjectName(a.subjectId)}</span>
                    </span>
                    <span className="font-display text-lg font-semibold tabular-nums text-royal-950">
                      {s.score}/{a.totalMarks}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
            <Card title="Notices" padded={false} action={<Link href="/student/notices" className="text-sm font-semibold text-royal-600 hover:text-royal-800">All</Link>}>
              <ul className="divide-y divide-royal-50">
                {notices.map((n) => (
                  <li key={n.id} className="px-5 py-3">
                    <p className="text-sm font-semibold text-royal-950">{n.title}</p>
                    <p className="line-clamp-2 text-xs text-slate-500">{n.body}</p>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </div>

        <div className="space-y-6">
          <Card
            title={isSchoolDay ? `Today · ${DAY_NAMES[day]}` : `Monday's lessons`}
            padded={false}
            action={<Link href="/student/timetable" className="text-sm font-semibold text-royal-600 hover:text-royal-800">Timetable</Link>}
          >
            <ol className="divide-y divide-royal-50">
              {PERIODS.map((p) => {
                const l = lessons.find((x) => x.period === p.period);
                return (
                  <li key={p.period}>
                    <div className="flex items-center gap-3 px-5 py-2.5">
                      <span className="w-16 shrink-0 text-xs text-slate-500">{p.time.split(" – ")[0]}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-royal-950">{l ? subjectName(l.subjectId) : "Free"}</span>
                        {l && <span className="block truncate text-xs text-slate-500">{teacherFor(l.subjectId)}</span>}
                      </span>
                    </div>
                    {BREAKS[p.period] && (
                      <p className="bg-slate-50 px-5 py-1 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-400">{BREAKS[p.period].label}</p>
                    )}
                  </li>
                );
              })}
            </ol>
          </Card>

          <Card title="Coming up" padded={false}>
            <ul className="divide-y divide-royal-50">
              {calendar.map((ev) => (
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
