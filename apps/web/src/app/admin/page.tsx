import type { Metadata } from "next";
import Link from "next/link";
import { Avatar, Badge, ButtonLinkSmall, Card, PageHeader, Progress, StatCard, statusTone } from "@/components/admin/ui";
import Icon from "@/components/ui/Icon";
import type { IconName } from "@/types/home";
import {
  calendar,
  cedis,
  classes,
  enquiries,
  findStudent,
  formatDate,
  payments,
  staff,
  studentName,
  students,
  termFeeFor,
} from "@/utils/admin-data";

export const metadata: Metadata = { title: "Dashboard" };

const LEVELS = ["Crèche & Nursery", "Kindergarten", "Primary", "JHS"] as const;

const quickActions: { label: string; href: string; icon: IconName }[] = [
  { label: "Take attendance", href: "/admin/attendance", icon: "clipboard" },
  { label: "Enter results", href: "/admin/results", icon: "chart" },
  { label: "Record a payment", href: "/admin/fees", icon: "wallet" },
  { label: "Post announcement", href: "/admin/announcements", icon: "megaphone" },
];

const eventTone = { Academic: "royal", Event: "gold", Holiday: "green", Meeting: "slate" } as const;

export default function DashboardPage() {
  const active = students.filter((s) => s.status === "Active");
  const teaching = staff.filter((s) => s.role === "Teacher" && s.active).length;
  const avgAttendance = Math.round(active.reduce((a, s) => a + s.attendance, 0) / active.length);
  const expected = active.reduce((a, s) => a + termFeeFor(s.classId), 0);
  const collected = payments.reduce((a, p) => a + p.amount, 0);
  const collectedPct = Math.round((collected / expected) * 100);
  const newEnquiries = enquiries.filter((e) => e.status === "New");
  const byLevel = LEVELS.map((level) => ({
    level,
    count: active.filter((s) => classes.find((c) => c.id === s.classId)?.level === level).length,
  }));
  const maxLevel = Math.max(...byLevel.map((l) => l.count));

  return (
    <>
      <PageHeader
        title="Welcome back, Mr. Annan"
        description="Here's an overview of the school this term."
        actions={
          <>
            <ButtonLinkSmall href="/admin/admissions" variant="outline" icon="inbox">
              {newEnquiries.length} new enquiries
            </ButtonLinkSmall>
            <ButtonLinkSmall href="/admin/students?new=1" icon="plus">
              Add student
            </ButtonLinkSmall>
          </>
        }
      />

      <p className="mb-6 flex items-center gap-2 rounded-xl bg-gold-50 px-4 py-2.5 text-sm text-royal-900 ring-1 ring-gold-300">
        <Icon name="sparkles" className="h-4 w-4 shrink-0 text-gold-600" />
        Preview: the portal shows sample data until it is connected to the school&apos;s records.
      </p>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Students enrolled" value={active.length} icon="graduation" hint={`Across ${classes.length} classes`} />
        <StatCard label="Teaching staff" value={teaching} icon="briefcase" tone="gold" hint={`${staff.length} staff in total`} />
        <StatCard label="Attendance this term" value={`${avgAttendance}%`} icon="clipboard" tone="green" hint="Average across all classes" />
        <StatCard
          label="Fees collected"
          value={cedis(collected)}
          icon="wallet"
          tone={collectedPct < 50 ? "red" : "royal"}
          hint={`${collectedPct}% of ${cedis(expected)} expected`}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card title="Enrolment by level" className="xl:col-span-2" action={<Link href="/admin/classes" className="text-sm font-semibold text-royal-600 hover:text-royal-800">View classes</Link>}>
          <ul className="space-y-5">
            {byLevel.map((l) => (
              <li key={l.level}>
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="font-semibold text-royal-950">{l.level}</span>
                  <span className="tabular-nums text-slate-500">{l.count} learners</span>
                </div>
                <Progress value={(l.count / maxLevel) * 100} />
              </li>
            ))}
          </ul>
          <div className="mt-6 grid grid-cols-3 gap-4 border-t border-royal-50 pt-5 text-center">
            <div>
              <p className="font-display text-2xl font-semibold text-royal-950">{active.filter((s) => s.gender === "Female").length}</p>
              <p className="text-xs text-slate-500">Girls</p>
            </div>
            <div>
              <p className="font-display text-2xl font-semibold text-royal-950">{active.filter((s) => s.gender === "Male").length}</p>
              <p className="text-xs text-slate-500">Boys</p>
            </div>
            <div>
              <p className="font-display text-2xl font-semibold text-royal-950">
                {active.filter((s) => s.admittedOn.startsWith("2026")).length}
              </p>
              <p className="text-xs text-slate-500">New this year</p>
            </div>
          </div>
        </Card>

        <Card title="Quick actions">
          <div className="grid grid-cols-2 gap-3">
            {quickActions.map((a) => (
              <Link
                key={a.label}
                href={a.href}
                className="group flex flex-col items-start gap-3 rounded-xl bg-slate-50 p-4 text-sm font-semibold text-royal-950 ring-1 ring-transparent transition hover:bg-royal-50 hover:ring-royal-200"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-royal-700 shadow-sm group-hover:bg-royal-700 group-hover:text-gold-400">
                  <Icon name={a.icon} className="h-5 w-5" />
                </span>
                {a.label}
              </Link>
            ))}
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card
          title="Latest enquiries"
          padded={false}
          action={<Link href="/admin/admissions" className="text-sm font-semibold text-royal-600 hover:text-royal-800">View all</Link>}
        >
          <ul className="divide-y divide-royal-50">
            {enquiries.slice(0, 5).map((e) => (
              <li key={e.id} className="flex items-center gap-3 px-5 py-3.5">
                <Avatar name={e.name} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-royal-950">{e.name}</p>
                  <p className="truncate text-xs text-slate-500">
                    {e.type} · {e.detail}
                  </p>
                </div>
                <Badge tone={statusTone(e.status)}>{e.status}</Badge>
              </li>
            ))}
          </ul>
        </Card>

        <Card
          title="Recent payments"
          padded={false}
          action={<Link href="/admin/fees" className="text-sm font-semibold text-royal-600 hover:text-royal-800">View all</Link>}
        >
          <ul className="divide-y divide-royal-50">
            {payments.slice(0, 5).map((p) => {
              const s = findStudent(p.studentId)!;
              return (
                <li key={p.id} className="flex items-center gap-3 px-5 py-3.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                    <Icon name="wallet" className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-royal-950">{studentName(s)}</p>
                    <p className="text-xs text-slate-500">
                      {p.method} · {formatDate(p.paidOn, { day: "numeric", month: "short" })}
                    </p>
                  </div>
                  <span className="text-sm font-bold tabular-nums text-royal-950">{cedis(p.amount)}</span>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card title="Coming up" padded={false}>
          <ul className="divide-y divide-royal-50">
            {calendar.map((ev) => (
              <li key={ev.title} className="flex items-center gap-4 px-5 py-3.5">
                <div className="w-11 shrink-0 rounded-lg bg-royal-50 py-1 text-center">
                  <p className="text-[10px] font-bold uppercase text-royal-600">{formatDate(ev.date, { month: "short" })}</p>
                  <p className="font-display text-lg font-semibold leading-none text-royal-950">{formatDate(ev.date, { day: "numeric" })}</p>
                </div>
                <p className="min-w-0 flex-1 text-sm font-semibold text-royal-950">{ev.title}</p>
                <Badge tone={eventTone[ev.kind]}>{ev.kind}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
