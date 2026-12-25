"use client";

import { useQuery } from "@tanstack/react-query";
import { adminQuery } from "@/components/admin/data/admin-query";
import { Loaded } from "@/components/admin/data/Loaded";
import { ListSkeleton } from "@/components/admin/data/Skeletons";
import AdminResultsView from "@/components/admin/views/AdminResultsView";
import type { ReferenceData } from "@/types/api";

export default function ResultsScreen({ classParam, subjectParam }: { classParam?: string; subjectParam?: string }) {
  const reference = useQuery(adminQuery("reference", "get"));
  return (
    <Loaded queries={{ reference }} fallback={<ListSkeleton />}>
      {(d) => <Results reference={d.reference} classParam={classParam} subjectParam={subjectParam} />}
    </Loaded>
  );
}

function Results({ reference, classParam, subjectParam }: { reference: ReferenceData; classParam?: string; subjectParam?: string }) {
  const classId = reference.classes.some((c) => c.id === classParam)
    ? classParam
    : (reference.classes.find((c) => c.level === "jhs") ?? reference.classes[0])?.id;
  const subjectId = reference.subjects.some((s) => s.id === subjectParam) ? subjectParam : reference.subjects[0]?.id;
  const sheet = useQuery({ ...adminQuery("results", "sheet", classId ?? "", subjectId ?? ""), enabled: !!classId && !!subjectId });

  const view = (data: { sheet: typeof sheet.data | null }) => (
    <AdminResultsView
      // Switching class or subject starts from the saved scores.
      key={`${classId}:${subjectId}`}
      classes={reference.classes}
      subjects={reference.subjects}
      termLabel={reference.currentTerm?.label ?? "this term"}
      classId={classId ?? ""}
      subjectId={subjectId ?? ""}
      sheet={data.sheet ?? null}
    />
  );
  if (!classId || !subjectId) return view({ sheet: null });
  return (
    <Loaded queries={{ sheet }} fallback={<ListSkeleton />}>
      {(d) => view(d)}
    </Loaded>
  );
}
