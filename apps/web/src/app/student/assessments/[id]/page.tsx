import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import StudentAssessmentView from "@/components/admin/views/StudentAssessmentView";
import { sampleBase } from "@/utils/learning-data";
import { myWork } from "@/utils/student-data";

export const metadata: Metadata = { title: "Assignment or test" };

export default async function StudentAssessmentPage(props: PageProps<"/student/assessments/[id]">) {
  await connection();
  const base = sampleBase();
  const { id } = await props.params;
  const item = myWork(base).find((w) => w.assessment.id === id);
  if (!item) notFound();
  return <StudentAssessmentView base={base} assessment={item.assessment} submission={item.submission} />;
}
