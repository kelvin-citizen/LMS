import type { Metadata } from "next";
import { connection } from "next/server";
import AssessmentsView from "@/components/admin/views/AssessmentsView";
import { sampleBase } from "@/utils/learning-data";

export const metadata: Metadata = { title: "Assignments & tests" };

export default async function AssessmentsPage() {
  await connection(); // open/closed depends on the current time
  return <AssessmentsView base={sampleBase()} />;
}
