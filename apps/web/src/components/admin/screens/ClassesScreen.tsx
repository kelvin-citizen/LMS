"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import ClassFormButton from "@/components/admin/ClassFormButton";
import { useCan } from "@/components/admin/data/AdminProviders";
import { adminQuery, adminQueryOrNull } from "@/components/admin/data/admin-query";
import { Loaded } from "@/components/admin/data/Loaded";
import { ListSkeleton } from "@/components/admin/data/Skeletons";
import { Avatar, Badge, Card, EmptyState, PageHeader, Progress } from "@/components/admin/ui";
import Icon from "@/components/ui/Icon";
import { formatPesewas } from "@/services";
import type { ClassRow, FeeSchedule, ReferenceData, SchoolLevel } from "@/types/api";
import { schoolLevelLabel } from "@/utils/labels";

const LEVELS: SchoolLevel[] = ["creche_nursery", "kindergarten", "primary", "jhs"];

export default function ClassesScreen() {
  const canSeeFees = useCan("fees");
  const classes = useQuery(adminQuery("classes", "list"));
  const reference = useQuery(adminQuery("reference", "get"));
  // Term fees are only shown to people who can see fees.
  const schedule = useQuery({ ...adminQueryOrNull("fees", "schedule"), enabled: canSeeFees });

  return (
    <Loaded queries={{ classes, reference }} fallback={<ListSkeleton />}>
      {(d) => <Classes classes={d.classes} reference={d.reference} schedule={schedule.data ?? null} />}
    </Loaded>
  );
}

function Classes({ classes, reference, schedule }: { classes: ClassRow[]; reference: ReferenceData; schedule: FeeSchedule | null }) {
  const feeFor = (level: SchoolLevel) => schedule?.amounts.find((a) => a.level === level)?.amountPesewas;

  return (
    <>
      <PageHeader
        title="Classes"
        description="Class lists, class teachers and how full each room is."
        actions={<ClassFormButton label="New class" staff={reference.staff} />}
      />

      {classes.length === 0 ? (
        <Card>
          <EmptyState icon="users" title="No classes yet">
            Add the school&apos;s first class with New class.
          </EmptyState>
        </Card>
      ) : (
        <div className="space-y-10">
          {LEVELS.map((level) => {
            const list = classes.filter((c) => c.level === level);
            if (list.length === 0) return null;
            const fee = feeFor(level);
            return (
              <section key={level}>
                <div className="mb-4 flex items-baseline justify-between gap-4">
                  <h2 className="font-display text-xl font-semibold text-royal-950">{schoolLevelLabel[level]}</h2>
                  {fee !== undefined && <p className="text-sm text-slate-500">Term fee {formatPesewas(fee)}</p>}
                </div>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {list.map((c) => {
                    const fill = c.capacity ? (c.size / c.capacity) * 100 : 0;
                    return (
                      <article key={c.id} className="rounded-2xl bg-white p-5 ring-1 ring-royal-100/80">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="text-lg font-bold text-royal-950">
                              <Link href={`/admin/classes/${c.id}`} className="hover:text-royal-700 hover:underline">
                                {c.name}
                              </Link>
                            </h3>
                            <p className="text-sm text-slate-500">{c.room}</p>
                          </div>
                          <Badge tone={fill >= 90 ? "red" : fill >= 70 ? "gold" : "green"}>
                            {c.size}/{c.capacity}
                          </Badge>
                        </div>
                        <div className="mt-4">
                          <Progress value={fill} tone={fill >= 90 ? "red" : "royal"} />
                          <p className="mt-2 text-xs text-slate-500">
                            {c.girls} girls · {c.boys} boys · {Math.max(0, c.capacity - c.size)} places free
                          </p>
                        </div>
                        <div className="mt-4 flex items-center gap-3 border-t border-royal-50 pt-4">
                          {c.classTeacher && <Avatar name={c.classTeacher} size="sm" />}
                          <div className="min-w-0 flex-1">
                            <p className="text-xs text-slate-500">Class teacher</p>
                            <p className="truncate text-sm font-semibold text-royal-950">{c.classTeacher ?? "Not assigned"}</p>
                          </div>
                        </div>
                        <div className="mt-4 grid grid-cols-3 gap-2 text-xs font-semibold">
                          <Link
                            href={`/admin/classes/${c.id}`}
                            className="flex flex-col items-center gap-1 rounded-lg bg-slate-50 py-2 text-royal-900 hover:bg-royal-50"
                          >
                            <Icon name="users" className="h-4 w-4 text-royal-600" />
                            Open class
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
      )}
    </>
  );
}
