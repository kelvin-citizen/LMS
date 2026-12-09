import type { Metadata } from "next";
import { RequirePermission } from "@/components/admin/data/RequirePermission";
import LessonPlansScreen from "@/components/admin/screens/LessonPlansScreen";
import type { ReviewTab } from "@/components/admin/views/LessonPlanReviewView";

export const metadata: Metadata = { title: "Lesson plans" };

const TABS: ReviewTab[] = ["waiting", "approved", "returned", "all"];

// Tab and teacher live in the URL (?tab, teacher); the data loads in the browser through the query cache.
export default async function LessonPlanReviewPage(props: PageProps<"/admin/lesson-plans">) {
  const { tab: tabParam, teacher: teacherParam } = await props.searchParams;
  const tab = TABS.find((t) => t === tabParam) ?? "waiting";
  const teacherId = typeof teacherParam === "string" && teacherParam ? teacherParam : undefined;
  return (
    <RequirePermission permission="lesson_plan_approval">
      <LessonPlansScreen tab={tab} teacherId={teacherId} />
    </RequirePermission>
  );
}
