"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { adminQuery } from "@/components/admin/data/admin-query";
import { Loaded } from "@/components/admin/data/Loaded";
import { ListSkeleton } from "@/components/admin/data/Skeletons";
import StudentsView from "@/components/admin/views/StudentsView";
import type { FeeStatus, Id, StudentStatus } from "@/types/api";

export default function StudentsScreen({
  filters,
  pageNo,
  pageSize,
  openNew,
}: {
  filters: { status: StudentStatus | "all"; feeStatus?: FeeStatus; classId?: Id; q?: string };
  pageNo: number;
  pageSize: number;
  openNew: boolean;
}) {
  // keepPreviousData: changing a filter or page keeps the current rows on screen until the new ones arrive.
  const page = useQuery({ ...adminQuery("students", "list", { ...filters, page: pageNo, pageSize }), placeholderData: keepPreviousData });
  const reference = useQuery(adminQuery("reference", "get"));

  return (
    <Loaded queries={{ page, reference }} fallback={<ListSkeleton />}>
      {(d) => (
        <StudentsView page={d.page} filters={filters} classes={d.reference.classes.map((c) => ({ id: c.id, name: c.name }))} openNew={openNew} />
      )}
    </Loaded>
  );
}
