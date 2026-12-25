"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { adminQuery } from "@/components/admin/data/admin-query";
import { Loaded } from "@/components/admin/data/Loaded";
import { ListSkeleton } from "@/components/admin/data/Skeletons";
import AnnouncementsView from "@/components/admin/views/AnnouncementsView";

export default function AnnouncementsScreen({ status }: { status: "all" | "published" | "draft" }) {
  const items = useQuery({ ...adminQuery("announcements", "list", status), placeholderData: keepPreviousData });

  return (
    <Loaded queries={{ items }} fallback={<ListSkeleton />}>
      {(d) => <AnnouncementsView items={d.items} status={status} />}
    </Loaded>
  );
}
