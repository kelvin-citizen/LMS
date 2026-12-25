"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { adminQuery } from "@/components/admin/data/admin-query";
import { Loaded } from "@/components/admin/data/Loaded";
import { ListSkeleton } from "@/components/admin/data/Skeletons";
import NewsListView from "@/components/admin/views/NewsListView";
import type { NewsStatus } from "@/types/api";

export default function NewsListScreen({ tab, status, q }: { tab: "posts" | "events"; status?: NewsStatus; q: string }) {
  const filtered = Boolean(status || q);
  // Every post (for the tab counts), the filtered list (only when a filter is set) and the calendar.
  const all = useQuery(adminQuery("news", "list"));
  const matching = useQuery({
    ...adminQuery("news", "list", { status, q: q || undefined }),
    enabled: filtered,
    placeholderData: keepPreviousData,
  });
  const events = useQuery(adminQuery("news", "events"));

  return (
    <Loaded queries={filtered ? { all, matching, events } : { all, matching: all, events }} fallback={<ListSkeleton />}>
      {(d) => <NewsListView tab={tab} status={status ?? "all"} q={q} posts={d.matching} allPosts={d.all} events={d.events} />}
    </Loaded>
  );
}
