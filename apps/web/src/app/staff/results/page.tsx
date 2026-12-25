import type { Metadata } from "next";
import ResultsView from "@/components/admin/views/ResultsView";
import { mySubjectIds, myTeachingClassIds } from "@/utils/staff-data";

export const metadata: Metadata = { title: "Results" };

// Teachers only see the classes and subjects they teach.
export default function StaffResultsPage() {
  return <ResultsView initialClass={myTeachingClassIds[0]} classIds={myTeachingClassIds} subjectIds={mySubjectIds} />;
}
