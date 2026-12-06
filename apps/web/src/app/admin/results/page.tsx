import type { Metadata } from "next";
import ResultsView from "@/components/admin/views/ResultsView";
import { classes } from "@/utils/admin-data";

export const metadata: Metadata = { title: "Results" };

export default async function ResultsPage(props: PageProps<"/admin/results">) {
  const { class: classId } = await props.searchParams;
  const valid = typeof classId === "string" && classes.some((c) => c.id === classId);
  return <ResultsView initialClass={valid ? classId : "jhs3"} />;
}
