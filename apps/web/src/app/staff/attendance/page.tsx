import type { Metadata } from "next";
import AttendanceView from "@/components/admin/views/AttendanceView";
import { myClassId, myTeachingClassIds } from "@/utils/staff-data";

export const metadata: Metadata = { title: "Attendance" };

// Class teachers take the register for their own class; subject teachers see their teaching classes.
export default function StaffAttendancePage() {
  const classIds = myClassId ? [myClassId] : myTeachingClassIds;
  return (
    <AttendanceView
      initialClass={classIds[0]}
      classIds={classIds}
      description="Take the morning register for your class. The school office sees absences straight away."
    />
  );
}
