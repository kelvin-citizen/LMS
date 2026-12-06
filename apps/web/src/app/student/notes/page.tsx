import type { Metadata } from "next";
import StudentNotesView from "@/components/admin/views/StudentNotesView";
import { sampleWeeklyNotes } from "@/utils/learning-data";
import { CURRENT_WEEK } from "@/utils/staff-data";
import { currentStudent } from "@/utils/student-data";

export const metadata: Metadata = { title: "Weekly notes" };

export default function StudentNotesPage() {
  const notes = sampleWeeklyNotes().filter((n) => n.published && n.classId === currentStudent.classId);
  return <StudentNotesView notes={notes} currentWeek={CURRENT_WEEK} />;
}
