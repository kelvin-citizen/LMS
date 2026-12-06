import type { Metadata } from "next";
import AttendanceView from "@/components/admin/views/AttendanceView";
import { classes } from "@/utils/admin-data";

export const metadata: Metadata = { title: "Attendance" };

export default async function AttendancePage(props: PageProps<"/admin/attendance">) {
  const { class: classId } = await props.searchParams;
  const valid = typeof classId === "string" && classes.some((c) => c.id === classId);
  return <AttendanceView initialClass={valid ? classId : "b1"} />;
}
