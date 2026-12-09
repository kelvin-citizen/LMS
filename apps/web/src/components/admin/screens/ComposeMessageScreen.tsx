"use client";

import { useQuery } from "@tanstack/react-query";
import { adminQuery, adminQueryOrNull } from "@/components/admin/data/admin-query";
import { Loaded } from "@/components/admin/data/Loaded";
import { FormSkeleton } from "@/components/admin/data/Skeletons";
import ComposeMessageView from "@/components/admin/views/ComposeMessageView";
import type { MessageAudience } from "@/types/api";

export default function ComposeMessageScreen({ studentId, classId, group }: { studentId?: string; classId?: string; group?: "owing" | "staff" }) {
  const reference = useQuery(adminQuery("reference", "get"));
  // An unknown or malformed id just opens a blank message.
  const studentQ = useQuery({ ...adminQueryOrNull("students", "get", studentId ?? ""), enabled: !!studentId });

  if (studentId && studentQ.isPending) return <FormSkeleton />;
  const student = studentId ? (studentQ.data ?? null) : null;

  return (
    <Loaded queries={{ reference }} fallback={<FormSkeleton />}>
      {({ reference: ref }) => {
        const cls = classId && ref.classes.some((c) => c.id === classId) ? classId : undefined;
        const initialGroup: MessageAudience["group"] = student ? "learners" : cls ? "classes" : (group ?? "all");
        return (
          <ComposeMessageView
            classes={ref.classes}
            termLabel={ref.currentTerm?.label ?? "this term's"}
            initialGroup={initialGroup}
            initialStudents={
              student
                ? [
                    {
                      id: student.id,
                      admissionNo: student.admissionNo,
                      firstName: student.firstName,
                      lastName: student.lastName,
                      className: student.class?.name ?? null,
                    },
                  ]
                : []
            }
            initialClasses={cls ? [cls] : []}
          />
        );
      }}
    </Loaded>
  );
}
