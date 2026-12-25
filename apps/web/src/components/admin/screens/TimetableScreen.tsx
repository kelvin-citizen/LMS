"use client";

import { useQuery } from "@tanstack/react-query";
import { adminQuery } from "@/components/admin/data/admin-query";
import { Loaded } from "@/components/admin/data/Loaded";
import { FormSkeleton } from "@/components/admin/data/Skeletons";
import { Card, EmptyState, PageHeader } from "@/components/admin/ui";
import TimetableEditorView from "@/components/admin/views/TimetableEditorView";
import type { ReferenceData } from "@/types/api";

export default function TimetableScreen({ classParam }: { classParam?: string }) {
  const reference = useQuery(adminQuery("reference", "get"));
  return (
    <Loaded queries={{ reference }} fallback={<FormSkeleton />}>
      {(d) => <Timetable reference={d.reference} classParam={classParam} />}
    </Loaded>
  );
}

function Timetable({ reference, classParam }: { reference: ReferenceData; classParam?: string }) {
  const cls = reference.classes.find((c) => c.id === classParam) ?? reference.classes[0];
  if (!cls) {
    return (
      <>
        <PageHeader title="Timetable" />
        <Card>
          <EmptyState icon="calendar" title="No classes yet">
            Add a class first, then build its timetable here.
          </EmptyState>
        </Card>
      </>
    );
  }
  if (!reference.currentTerm) {
    return (
      <>
        <PageHeader title="Timetable" />
        <Card>
          <EmptyState icon="calendar" title="No current term">
            Timetables belong to a term. Set the current term in Settings first.
          </EmptyState>
        </Card>
      </>
    );
  }
  // A new class starts a fresh editor (no edits carried over).
  return <ClassTimetable key={cls.id} classId={cls.id} reference={reference} termLabel={`${reference.currentTerm.label} · ${reference.currentTerm.academicYear}`} />;
}

function ClassTimetable({ classId, reference, termLabel }: { classId: string; reference: ReferenceData; termLabel: string }) {
  const week = useQuery(adminQuery("timetable", "forClass", classId));
  const detail = useQuery(adminQuery("classes", "get", classId));
  return (
    <Loaded queries={{ week, detail }} fallback={<FormSkeleton />} notFound="This class could not be found.">
      {(d) => (
        <TimetableEditorView
          key={`${classId}:${d.week.termId}`}
          classId={classId}
          classes={reference.classes}
          periods={d.week.periods}
          slots={d.week.slots}
          subjects={d.detail.subjects}
          termLabel={termLabel}
        />
      )}
    </Loaded>
  );
}
