import type { Metadata } from "next";
import { RequirePermission } from "@/components/admin/data/RequirePermission";
import ResultsScreen from "@/components/admin/screens/ResultsScreen";

export const metadata: Metadata = { title: "Results" };

// Class and subject live in the URL (?class, subject); the data loads in the browser through the query cache.
export default async function ResultsPage(props: PageProps<"/admin/results">) {
  const { class: classParam, subject: subjectParam } = await props.searchParams;
  return (
    <RequirePermission permission="results">
      <ResultsScreen
        classParam={typeof classParam === "string" ? classParam : undefined}
        subjectParam={typeof subjectParam === "string" ? subjectParam : undefined}
      />
    </RequirePermission>
  );
}
