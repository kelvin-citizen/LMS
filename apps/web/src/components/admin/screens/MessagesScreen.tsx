"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { adminQuery } from "@/components/admin/data/admin-query";
import { Loaded } from "@/components/admin/data/Loaded";
import { ListSkeleton } from "@/components/admin/data/Skeletons";
import MessagesView from "@/components/admin/views/MessagesView";

export default function MessagesScreen({ channel, q, page }: { channel?: "sms" | "email"; q?: string; page: number }) {
  const messages = useQuery({ ...adminQuery("messages", "list", { channel, q, page }), placeholderData: keepPreviousData });
  return (
    <Loaded queries={{ messages }} fallback={<ListSkeleton />}>
      {(d) => <MessagesView channel={channel ?? "all"} query={q ?? ""} messages={d.messages} />}
    </Loaded>
  );
}
