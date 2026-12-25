import type { Metadata } from "next";
import TimetableGrid from "@/components/admin/TimetableGrid";
import { PageHeader } from "@/components/admin/ui";
import { classTimetable, studentClass, subjectName, teacherFor } from "@/utils/student-data";

export const metadata: Metadata = { title: "Timetable" };

const SUBJECT_COLOURS: Record<string, string> = {
  math: "border-royal-600 bg-royal-50 text-royal-900",
  eng: "border-gold-500 bg-gold-50 text-royal-950",
  sci: "border-emerald-500 bg-emerald-50 text-emerald-950",
  soc: "border-sky-500 bg-sky-50 text-sky-950",
  comp: "border-violet-500 bg-violet-50 text-violet-950",
  rme: "border-rose-400 bg-rose-50 text-rose-950",
  cad: "border-orange-400 bg-orange-50 text-orange-950",
  fre: "border-teal-500 bg-teal-50 text-teal-950",
};

export default function StudentTimetablePage() {
  return (
    <>
      <PageHeader title={`${studentClass.name} timetable`} description={`${studentClass.room}. Times are a sample bell schedule until the school's is added.`} />
      <TimetableGrid
        slots={classTimetable}
        title={(slot) => subjectName(slot.subjectId)}
        subtitle={(slot) => teacherFor(slot.subjectId)}
        colour={(slot) => SUBJECT_COLOURS[slot.subjectId] ?? "border-slate-400 bg-slate-50 text-slate-900"}
      />
    </>
  );
}
