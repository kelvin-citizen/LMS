import type { Metadata } from "next";
import { RequirePermission } from "@/components/admin/data/RequirePermission";
import AttendanceScreen from "@/components/admin/screens/AttendanceScreen";
import { todayIso } from "@/utils/labels";

export const metadata: Metadata = { title: "Attendance" };

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

// Class and day live in the URL (?class, date); the data loads in the browser through the query cache.
export default async function AttendancePage(props: PageProps<"/admin/attendance">) {
  const { class: classParam, date: dateParam } = await props.searchParams;
  const today = todayIso();
  // No future dates: the API refuses to save them.
  const date = typeof dateParam === "string" && ISO_DATE.test(dateParam) && dateParam <= today ? dateParam : today;
  return (
    <RequirePermission permission="attendance">
      <AttendanceScreen classParam={typeof classParam === "string" ? classParam : undefined} date={date} today={today} />
    </RequirePermission>
  );
}
