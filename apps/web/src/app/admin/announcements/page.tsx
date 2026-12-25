import type { Metadata } from "next";
import { RequirePermission } from "@/components/admin/data/RequirePermission";
import AnnouncementsScreen from "@/components/admin/screens/AnnouncementsScreen";

export const metadata: Metadata = { title: "Announcements" };

const STATUSES = ["all", "published", "draft"] as const;
type Status = (typeof STATUSES)[number];

// The status filter lives in the URL (?status); the data loads in the browser through the query cache.
export default async function AnnouncementsPage(props: PageProps<"/admin/announcements">) {
  const { status: raw } = await props.searchParams;
  const status: Status = STATUSES.includes(raw as Status) ? (raw as Status) : "all";
  return (
    <RequirePermission permission="messages">
      <AnnouncementsScreen status={status} />
    </RequirePermission>
  );
}
