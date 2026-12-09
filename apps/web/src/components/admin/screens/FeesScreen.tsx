"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { adminQuery, adminQueryOrNull } from "@/components/admin/data/admin-query";
import { Loaded } from "@/components/admin/data/Loaded";
import { ListSkeleton } from "@/components/admin/data/Skeletons";
import FeesView from "@/components/admin/views/FeesView";

export default function FeesScreen({
  tab,
  classId,
  q,
  page,
  studentId,
}: {
  tab: "balances" | "payments";
  classId?: string;
  q?: string;
  page: number;
  studentId?: string;
}) {
  const reference = useQuery(adminQuery("reference", "get"));
  const summary = useQuery(adminQuery("fees", "summary"));
  const schedule = useQuery(adminQuery("fees", "schedule"));
  const balances = useQuery({ ...adminQuery("fees", "balances", { classId, q }), enabled: tab === "balances", placeholderData: keepPreviousData });
  const payments = useQuery({ ...adminQuery("fees", "payments", { classId, q, page }), enabled: tab === "payments", placeholderData: keepPreviousData });
  // ?student= opens "Record payment" for that learner (e.g. from their student page).
  const student = useQuery({ ...adminQueryOrNull("students", "get", studentId ?? ""), enabled: !!studentId });

  if (studentId && student.isPending) return <ListSkeleton />;
  const s = student.data;

  return (
    <Loaded queries={{ reference, summary, schedule, rows: tab === "balances" ? balances : payments }} fallback={<ListSkeleton />}>
      {(d) => (
        <FeesView
          tab={tab}
          classId={classId ?? "all"}
          query={q ?? ""}
          classes={d.reference.classes}
          termLabel={d.reference.currentTerm ? `${d.reference.currentTerm.label} ${d.reference.currentTerm.academicYear}` : "this term"}
          summary={d.summary}
          schedule={d.schedule}
          balances={tab === "balances" ? (balances.data ?? null) : null}
          payments={tab === "payments" ? (payments.data ?? null) : null}
          initialStudent={
            studentId && s && s.status === "active"
              ? {
                  id: s.id,
                  admissionNo: s.admissionNo,
                  firstName: s.firstName,
                  lastName: s.lastName,
                  className: s.class?.name ?? null,
                  balancePesewas: s.fees?.balancePesewas ?? null,
                  feeStatus: s.fees?.feeStatus ?? null,
                }
              : undefined
          }
        />
      )}
    </Loaded>
  );
}
