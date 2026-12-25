import type { Metadata } from "next";
import { RequirePermission } from "@/components/admin/data/RequirePermission";
import TimetableScreen from "@/components/admin/screens/TimetableScreen";

export const metadata: Metadata = { title: "Timetable" };

// The class lives in the URL (?class); the data loads in the browser through the query cache.
export default async function TimetablePage(props: PageProps<"/admin/timetable">) {
  const { class: classParam } = await props.searchParams;
  return (
    <RequirePermission permission="students">
      <TimetableScreen classParam={typeof classParam === "string" ? classParam : undefined} />
    </RequirePermission>
  );
}
