"use client";

import { useQuery } from "@tanstack/react-query";
import { adminQuery } from "@/components/admin/data/admin-query";
import { Loaded } from "@/components/admin/data/Loaded";
import { FormSkeleton } from "@/components/admin/data/Skeletons";
import StudentEditView from "@/components/admin/views/StudentEditView";

export default function StudentEditScreen({ id }: { id: string }) {
  const student = useQuery(adminQuery("students", "get", id));
  const reference = useQuery(adminQuery("reference", "get"));
  return (
    <Loaded queries={{ student, reference }} fallback={<FormSkeleton />} notFound="This learner could not be found.">
      {(d) => (
        <>
          <title>{`Edit ${d.student.firstName} ${d.student.lastName} · Admin | Child Time Preparatory`}</title>
          <StudentEditView student={d.student} classes={d.reference.classes.map((c) => ({ id: c.id, name: c.name }))} />
        </>
      )}
    </Loaded>
  );
}
