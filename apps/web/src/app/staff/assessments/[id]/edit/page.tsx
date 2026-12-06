import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import AssessmentEditorView from "@/components/admin/views/AssessmentEditorView";
import { sampleAssessments, sampleBase } from "@/utils/learning-data";
import { CURRENT_TEACHER_ID } from "@/utils/staff-data";

export const metadata: Metadata = { title: "Edit assignment or test" };

export default async function EditAssessmentPage(props: PageProps<"/staff/assessments/[id]/edit">) {
  await connection();
  const base = sampleBase();
  const { id } = await props.params;
  const assessment = sampleAssessments(base).find((a) => a.id === id && a.teacherId === CURRENT_TEACHER_ID);
  if (!assessment) notFound();
  return <AssessmentEditorView base={base} initial={assessment} kind={assessment.kind} />;
}
