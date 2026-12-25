import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import AssessmentDetailView from "@/components/admin/views/AssessmentDetailView";
import { sampleAssessments, sampleBase, sampleSubmissions } from "@/utils/learning-data";
import { CURRENT_TEACHER_ID } from "@/utils/staff-data";

export const metadata: Metadata = { title: "Assignment or test" };

export default async function AssessmentPage(props: PageProps<"/staff/assessments/[id]">) {
  await connection();
  const base = sampleBase();
  const { id } = await props.params;
  const all = sampleAssessments(base);
  const assessment = all.find((a) => a.id === id && a.teacherId === CURRENT_TEACHER_ID);
  if (!assessment) notFound();
  if (!assessment.published) {
    redirect(`/staff/assessments/${id}/edit`);
  }
  const submissions = sampleSubmissions([assessment], base);
  return <AssessmentDetailView base={base} assessment={assessment} submissions={submissions} />;
}
