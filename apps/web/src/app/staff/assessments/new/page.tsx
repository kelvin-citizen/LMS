import type { Metadata } from "next";
import { connection } from "next/server";
import AssessmentEditorView from "@/components/admin/views/AssessmentEditorView";
import { sampleBase } from "@/utils/learning-data";

export const metadata: Metadata = { title: "New assignment or test" };

export default async function NewAssessmentPage(props: PageProps<"/staff/assessments/new">) {
  await connection();
  const { kind } = await props.searchParams;
  return <AssessmentEditorView base={sampleBase()} kind={kind === "Test" ? "Test" : "Assignment"} />;
}
