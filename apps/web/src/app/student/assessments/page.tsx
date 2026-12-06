import type { Metadata } from "next";
import { connection } from "next/server";
import StudentAssessmentsView from "@/components/admin/views/StudentAssessmentsView";
import { sampleBase } from "@/utils/learning-data";
import { myWork } from "@/utils/student-data";

export const metadata: Metadata = { title: "Assignments & tests" };

export default async function StudentAssessmentsPage() {
  await connection();
  const base = sampleBase();
  return <StudentAssessmentsView base={base} work={myWork(base)} />;
}
