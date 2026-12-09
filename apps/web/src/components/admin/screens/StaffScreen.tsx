"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { adminQuery } from "@/components/admin/data/admin-query";
import { Loaded } from "@/components/admin/data/Loaded";
import { ListSkeleton } from "@/components/admin/data/Skeletons";
import StaffView from "@/components/admin/views/StaffView";
import type { StaffRole } from "@/types/api";

export default function StaffScreen({ role, q }: { role?: StaffRole; q: string }) {
  // keepPreviousData: changing a filter keeps the current rows on screen until the new ones arrive.
  const staff = useQuery({ ...adminQuery("staff", "list", { role, q: q || undefined }), placeholderData: keepPreviousData });
  const reference = useQuery(adminQuery("reference", "get"));

  return (
    <Loaded queries={{ staff, reference }} fallback={<ListSkeleton />}>
      {(d) => <StaffView staff={d.staff} classes={d.reference.classes} role={role ?? "all"} q={q} />}
    </Loaded>
  );
}
