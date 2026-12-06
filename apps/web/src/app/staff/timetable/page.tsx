import type { Metadata } from "next";
import TimetableGrid from "@/components/admin/TimetableGrid";
import { Button, PageHeader } from "@/components/admin/ui";
import { findClass, subjects } from "@/utils/admin-data";
import { timetable } from "@/utils/staff-data";

export const metadata: Metadata = { title: "Timetable" };

// One colour per class so a teacher can scan the week quickly.
const CLASS_COLOURS: Record<string, string> = {
  jhs1: "border-royal-600 bg-royal-50 text-royal-900",
  jhs2: "border-gold-500 bg-gold-50 text-royal-950",
  jhs3: "border-emerald-500 bg-emerald-50 text-emerald-950",
};
const fallbackColour = "border-slate-400 bg-slate-50 text-slate-900";

export default function TimetablePage() {
  const perWeek = timetable.length;
  const classCounts = Object.entries(
    timetable.reduce<Record<string, number>>((acc, t) => ({ ...acc, [t.classId]: (acc[t.classId] ?? 0) + 1 }), {}),
  );

  return (
    <>
      <PageHeader
        title="My timetable"
        description={`${perWeek} lessons a week. Times are a sample bell schedule until the school's is added.`}
        actions={
          <Button variant="outline" icon="download">
            Print
          </Button>
        }
      />

      <div className="mb-5 flex flex-wrap gap-2">
        {classCounts.map(([classId, n]) => (
          <span
            key={classId}
            className={`inline-flex items-center gap-2 rounded-full border-l-4 px-3 py-1 text-xs font-semibold ${CLASS_COLOURS[classId] ?? fallbackColour}`}
          >
            {findClass(classId)?.name} · {n} lessons
          </span>
        ))}
      </div>

      <TimetableGrid
        slots={timetable}
        title={(slot) => findClass(slot.classId)?.name}
        subtitle={(slot) => subjects.find((s) => s.id === slot.subjectId)?.name}
        colour={(slot) => CLASS_COLOURS[slot.classId] ?? fallbackColour}
      />
    </>
  );
}
