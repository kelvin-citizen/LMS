import type { Metadata } from "next";
import NoticeList from "@/components/admin/NoticeList";
import { PageHeader } from "@/components/admin/ui";
import { announcements } from "@/utils/admin-data";
import { studentClass } from "@/utils/student-data";

export const metadata: Metadata = { title: "Notices" };

export default function StudentNoticesPage() {
  const isJhs = studentClass.level === "JHS";
  return (
    <>
      <PageHeader title="Notices" description="News and reminders from your school." />
      <NoticeList notices={announcements.filter((a) => a.audience === "Everyone" || (isJhs && a.audience === "JHS"))} highlight="JHS" />
    </>
  );
}
