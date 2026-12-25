"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useAdminMe, useCan } from "@/components/admin/data/AdminProviders";
import { adminQuery, adminQueryOrNull } from "@/components/admin/data/admin-query";
import { Loaded } from "@/components/admin/data/Loaded";
import { DashboardSkeleton } from "@/components/admin/data/Skeletons";
import { Avatar, Badge, ButtonLinkSmall, Card, PageHeader, Progress, StatCard, statusTone } from "@/components/admin/ui";
import Icon from "@/components/ui/Icon";
import { formatPesewas } from "@/services";
import type { ClassRow, Dashboard, Me, SchoolLevel } from "@/types/api";
import type { IconName } from "@/types/home";
import { calendarKindLabel, enquiryStatusLabel, enquiryTypeLabel, formatDay, paymentMethodLabel, roleLabel, schoolLevelLabel } from "@/utils/labels";

const LEVELS: SchoolLevel[] = ["creche_nursery", "kindergarten", "primary", "jhs"];

const quickActions: { label: string; href: string; icon: IconName }[] = [
  { label: "Take attendance", href: "/admin/attendance", icon: "clipboard" },
  { label: "Enter results", href: "/admin/results", icon: "chart" },
  { label: "Record a payment", href: "/admin/fees", icon: "wallet" },
  { label: "Message parents", href: "/admin/messages/new", icon: "message" },
  { label: "Review lesson plans", href: "/admin/lesson-plans", icon: "book" },
];

const eventTone = { academic: "royal", event: "gold", holiday: "green", meeting: "slate" } as const;

export default function DashboardScreen({ denied }: { denied: boolean }) {
  const me = useAdminMe();
  // Enrolment by level comes from the class list, which needs the "students" permission.
  const canSeeClasses = useCan("students");
  const dashboard = useQuery(adminQuery("dashboard", "get"));
  const classes = useQuery({ ...adminQueryOrNull("classes", "list"), enabled: canSeeClasses });

  if (canSeeClasses && classes.data === undefined && !dashboard.isError) return <DashboardSkeleton />;
  return (
    <Loaded queries={{ dashboard }} fallback={<DashboardSkeleton />}>
      {({ dashboard: d }) => <DashboardBody me={me} d={d} classList={canSeeClasses ? (classes.data ?? null) : null} denied={denied} />}
    </Loaded>
  );
}

function DashboardBody({ me, d, classList, denied }: { me: Me; d: Dashboard; classList: ClassRow[] | null; denied: boolean }) {
  const byLevel = LEVELS.map((level) => ({
    level: schoolLevelLabel[level],
    count: (classList ?? []).filter((c: ClassRow) => c.level === level).reduce((a, c) => a + c.size, 0),
  }));
  const maxLevel = Math.max(1, ...byLevel.map((l) => l.count));
  const att = d.attendance;

  return (
    <>
      <PageHeader
        title={`Welcome back, ${me.name}`}
        description={`${roleLabel[me.role]} · here's an overview of the school for ${d.term.label}, ${d.term.academicYear}.`}
        actions={
          <>
            <ButtonLinkSmall href="/admin/admissions" variant="outline" icon="inbox">
              {d.newEnquiries.length} new {d.newEnquiries.length === 1 ? "enquiry" : "enquiries"}
            </ButtonLinkSmall>
            <ButtonLinkSmall href="/admin/students?new=1" icon="plus">
              Add student
            </ButtonLinkSmall>
          </>
        }
      />

      {denied && (
        <p role="status" className="mb-6 flex items-center gap-2 rounded-xl bg-gold-50 px-4 py-2.5 text-sm text-royal-900 ring-1 ring-gold-300">
          <Icon name="lock" className="h-4 w-4 shrink-0 text-gold-600" />
          Your role does not include that area. Ask an administrator if you need access.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Students enrolled" value={d.students.total} icon="graduation" hint={`Across ${d.classes} classes`} />
        <StatCard label="Active staff" value={d.staff} icon="briefcase" tone="gold" hint={`${d.lessonPlansWaiting} lesson plans waiting for review`} />
        <StatCard
          label="Attendance"
          value={att.percent === null ? "—" : `${att.percent}%`}
          icon="clipboard"
          tone="green"
          hint={att.date ? `${formatDay(att.date, { weekday: "short", day: "numeric", month: "short" })} · ${att.registersTaken} registers taken` : "No registers taken yet"}
        />
        <StatCard
          label="Fees collected"
          value={formatPesewas(d.fees.paidPesewas)}
          icon="wallet"
          tone={d.fees.collectionRate < 50 ? "red" : "royal"}
          hint={`${d.fees.collectionRate}% of ${formatPesewas(d.fees.duePesewas)} due · ${d.fees.learnersOwing} owing`}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card title="Enrolment by level" className="xl:col-span-2" action={<Link href="/admin/classes" className="text-sm font-semibold text-royal-600 hover:text-royal-800">View classes</Link>}>
          {!classList && <p className="mb-5 text-sm text-slate-500">Class numbers are not available for your role.</p>}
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
              <p className="font-display text-2xl font-semibold text-royal-950">{d.students.girls}</p>
              <p className="text-xs text-slate-500">Girls</p>
            </div>
            <div>
              <p className="font-display text-2xl font-semibold text-royal-950">{d.students.boys}</p>
              <p className="text-xs text-slate-500">Boys</p>
            </div>
            <div>
              <p className="font-display text-2xl font-semibold text-royal-950">{d.classes}</p>
              <p className="text-xs text-slate-500">Classes</p>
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
          title="New enquiries"
          padded={false}
          action={<Link href="/admin/admissions" className="text-sm font-semibold text-royal-600 hover:text-royal-800">View all</Link>}
        >
          {d.newEnquiries.length === 0 && <p className="px-5 py-6 text-sm text-slate-500">No new enquiries.</p>}
          <ul className="divide-y divide-royal-50">
            {d.newEnquiries.map((e) => (
              <li key={e.id}>
                <Link href={`/admin/admissions?enquiry=${e.id}`} className="flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50">
                <Avatar name={e.name} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-royal-950">{e.name}</p>
                  <p className="truncate text-xs text-slate-500">
                    {enquiryTypeLabel[e.type]} · {e.detail}
                  </p>
                </div>
                <Badge tone={statusTone(enquiryStatusLabel[e.status])}>{enquiryStatusLabel[e.status]}</Badge>
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        <Card
          title="Recent payments"
          padded={false}
          action={<Link href="/admin/fees" className="text-sm font-semibold text-royal-600 hover:text-royal-800">View all</Link>}
        >
          {d.recentPayments.length === 0 && <p className="px-5 py-6 text-sm text-slate-500">No payments recorded yet.</p>}
          <ul className="divide-y divide-royal-50">
            {d.recentPayments.map((p) => {
              return (
                <li key={p.id}>
                  <Link href={`/admin/fees/receipts/${p.id}`} className="flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                    <Icon name="wallet" className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-royal-950">{p.studentName}</p>
                    <p className="text-xs text-slate-500">
                      {paymentMethodLabel[p.method]} · {formatDay(p.paidOn, { day: "numeric", month: "short" })}
                      {p.className ? ` · ${p.className}` : ""}
                    </p>
                  </div>
                  <span className="text-sm font-bold tabular-nums text-royal-950">{formatPesewas(p.amountPesewas)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card title="Coming up" padded={false}>
          {d.upcomingEvents.length === 0 && <p className="px-5 py-6 text-sm text-slate-500">Nothing on the calendar.</p>}
          <ul className="divide-y divide-royal-50">
            {d.upcomingEvents.map((ev) => (
              <li key={ev.id} className="flex items-center gap-4 px-5 py-3.5">
                <div className="w-11 shrink-0 rounded-lg bg-royal-50 py-1 text-center">
                  <p className="text-[10px] font-bold uppercase text-royal-600">{formatDay(ev.date, { month: "short" })}</p>
                  <p className="font-display text-lg font-semibold leading-none text-royal-950">{formatDay(ev.date, { day: "numeric" })}</p>
                </div>
                <p className="min-w-0 flex-1 text-sm font-semibold text-royal-950">{ev.title}</p>
                <Badge tone={eventTone[ev.kind]}>{calendarKindLabel[ev.kind]}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
