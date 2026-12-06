import type { Metadata } from "next";
import Link from "next/link";
import { Avatar, Badge, Button, PageHeader, Progress } from "@/components/admin/ui";
import Icon from "@/components/ui/Icon";
import { classes, classSize, findStaff, students, TERM_FEES } from "@/utils/admin-data";

export const metadata: Metadata = { title: "Classes" };

const LEVELS = ["Crèche & Nursery", "Kindergarten", "Primary", "JHS"] as const;

export default function ClassesPage() {
  return (
    <>
      <PageHeader
        title="Classes"
        description="Class lists, class teachers and how full each room is."
        actions={<Button icon="plus">New class</Button>}
      />

      <div className="space-y-10">
        {LEVELS.map((level) => {
          const list = classes.filter((c) => c.level === level);
          return (
            <section key={level}>
              <div className="mb-4 flex items-baseline justify-between gap-4">
                <h2 className="font-display text-xl font-semibold text-royal-950">{level}</h2>
                <p className="text-sm text-slate-500">Term fee GH₵ {TERM_FEES[level].toLocaleString()}</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {list.map((c) => {
                  const size = classSize(c.id);
                  const teacher = findStaff(c.teacherId);
                  const girls = students.filter((s) => s.classId === c.id && s.status === "Active" && s.gender === "Female").length;
                  const fill = (size / c.capacity) * 100;
                  return (
                    <article key={c.id} className="rounded-2xl bg-white p-5 ring-1 ring-royal-100/80">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-lg font-bold text-royal-950">{c.name}</h3>
                          <p className="text-sm text-slate-500">{c.room}</p>
                        </div>
                        <Badge tone={fill >= 90 ? "red" : fill >= 70 ? "gold" : "green"}>
                          {size}/{c.capacity}
                        </Badge>
                      </div>
                      <div className="mt-4">
                        <Progress value={fill} tone={fill >= 90 ? "red" : "royal"} />
                        <p className="mt-2 text-xs text-slate-500">
                          {girls} girls · {size - girls} boys · {c.capacity - size} places free
                        </p>
                      </div>
                      <div className="mt-4 flex items-center gap-3 border-t border-royal-50 pt-4">
                        {teacher && <Avatar name={teacher.name} size="sm" />}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-slate-500">Class teacher</p>
                          <p className="truncate text-sm font-semibold text-royal-950">{teacher?.name ?? "Not assigned"}</p>
                        </div>
                      </div>
                      <div className="mt-4 grid grid-cols-3 gap-2 text-xs font-semibold">
                        <Link
                          href={`/admin/students?class=${c.id}`}
                          className="flex flex-col items-center gap-1 rounded-lg bg-slate-50 py-2 text-royal-900 hover:bg-royal-50"
                        >
                          <Icon name="users" className="h-4 w-4 text-royal-600" />
                          Students
                        </Link>
                        <Link
                          href={`/admin/attendance?class=${c.id}`}
                          className="flex flex-col items-center gap-1 rounded-lg bg-slate-50 py-2 text-royal-900 hover:bg-royal-50"
                        >
                          <Icon name="clipboard" className="h-4 w-4 text-royal-600" />
                          Register
                        </Link>
                        <Link
                          href={`/admin/results?class=${c.id}`}
                          className="flex flex-col items-center gap-1 rounded-lg bg-slate-50 py-2 text-royal-900 hover:bg-royal-50"
                        >
                          <Icon name="chart" className="h-4 w-4 text-royal-600" />
                          Results
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
