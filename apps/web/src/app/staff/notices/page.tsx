import type { Metadata } from "next";
import NoticeList from "@/components/admin/NoticeList";
import { PageHeader } from "@/components/admin/ui";
import { announcements } from "@/utils/admin-data";
import { myTeachingClassIds } from "@/utils/staff-data";

export const metadata: Metadata = { title: "Notices" };

export default function NoticesPage() {
  const teachesJhs = myTeachingClassIds.some((id) => id.startsWith("jhs"));
  return (
    <>
      <PageHeader title="Notices" description="Announcements from the school office and head teacher." />
      <NoticeList notices={announcements.filter((a) => a.audience !== "JHS" || teachesJhs)} highlight="Staff" />
    </>
  );
}
