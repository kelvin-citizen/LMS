"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { adminQuery } from "@/components/admin/data/admin-query";
import { Loaded } from "@/components/admin/data/Loaded";
import { ListSkeleton } from "@/components/admin/data/Skeletons";
import LessonPlanReviewView, { type ReviewTab } from "@/components/admin/views/LessonPlanReviewView";

const TAB_STATUS = { waiting: "submitted", approved: "approved", returned: "returned", all: "all" } as const;

export default function LessonPlansScreen({ tab, teacherId }: { tab: ReviewTab; teacherId?: string }) {
  const plans = useQuery({ ...adminQuery("lessonPlans", "list", { status: TAB_STATUS[tab], teacherId }), placeholderData: keepPreviousData });
  const reference = useQuery(adminQuery("reference", "get"));

  return (
    <Loaded queries={{ plans, reference }} fallback={<ListSkeleton />}>
      {(d) => (
        <LessonPlanReviewView
          tab={tab}
          teacherId={teacherId ?? "all"}
          plans={d.plans}
          teachers={d.reference.staff.filter((s) => s.role === "teacher" || s.role === "head_teacher")}
        />
      )}
    </Loaded>
  );
}
