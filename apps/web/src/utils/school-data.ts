import type { LessonNote, TimetableSlot } from "@/types/admin";
import { findClass, findStaff } from "@/utils/admin-data";
import { CURRENT_TEACHER_ID, DAYS, lessonNotes, timetable as mathsTimetable } from "@/utils/staff-data";

// SAMPLE school-wide data for the admin portal that builds on the staff portal's sample data.

/** Lesson plans from every teacher, for the head teacher's review queue. Drafts are never shown. */
export const schoolLessonPlans: LessonNote[] = [
  ...lessonNotes.filter((n) => n.status !== "Draft").map((n) => ({ ...n, teacherId: CURRENT_TEACHER_ID })),
  {
    id: "sp1",
    teacherId: "t14",
    week: 14,
    classId: "jhs1",
    subjectId: "sci",
    topic: "Separating mixtures",
    objectives: "Learners describe filtration, evaporation and decantation and choose a method for a given mixture.",
    activities: "Demonstration with sand, salt and water. Groups separate a mixture and record each step.",
    resources: "Beakers, filter paper, sand, salt, Bunsen burner.",
    assessment: "Group lab sheet and two short questions.",
    status: "Submitted",
    updatedAt: "2026-12-04T15:10:00",
  },
  {
    id: "sp2",
    teacherId: "t07",
    week: 14,
    classId: "b1",
    subjectId: "eng",
    topic: "Reading: two-letter blends",
    objectives: "Learners read and write words with bl, cl, fl and pl blends.",
    activities: "Phonics song, flash cards, matching game in pairs, guided reading.",
    resources: "Flash cards, reader pp. 22–25.",
    assessment: "Read ten blend words aloud to the teacher.",
    status: "Submitted",
    updatedAt: "2026-12-04T12:30:00",
  },
  {
    id: "sp3",
    teacherId: "t11",
    week: 14,
    classId: "b5",
    subjectId: "math",
    topic: "Fractions of a quantity",
    objectives: "Learners find a fraction of a whole number and solve word problems.",
    activities: "Sharing activity with bottle tops, worked examples, word problems in groups.",
    resources: "Bottle tops, textbook pp. 61–64.",
    assessment: "Five-question exercise.",
    status: "Approved",
    feedback: "Clear and practical.",
    updatedAt: "2026-11-30T10:00:00",
  },
  {
    id: "sp4",
    teacherId: "t16",
    week: 14,
    classId: "jhs2",
    subjectId: "comp",
    topic: "Spreadsheets: formulas",
    objectives: "Learners use SUM and AVERAGE and copy formulas down a column.",
    activities: "Teacher demo on the projector, then a class marks sheet in the lab.",
    resources: "Computer lab, sample marks file.",
    assessment: "Learners submit their completed sheet.",
    status: "Submitted",
    updatedAt: "2026-12-05T09:45:00",
  },
];

/** Who teaches each subject in a class: JHS uses subject teachers, lower classes their class teacher. */
const JHS_SUBJECT_TEACHERS: Record<string, string> = {
  eng: "t15",
  math: "t13",
  sci: "t14",
  soc: "t12",
  comp: "t16",
  rme: "t12",
  cad: "t10",
  fre: "t17",
};

export function teacherIdFor(classId: string, subjectId: string): string | undefined {
  const cls = findClass(classId);
  if (!cls) return undefined;
  return cls.level === "JHS" ? JHS_SUBJECT_TEACHERS[subjectId] : cls.teacherId;
}

export const teacherNameFor = (classId: string, subjectId: string) => findStaff(teacherIdFor(classId, subjectId) ?? "")?.name;

const ROTATION = ["eng", "sci", "soc", "comp", "eng", "rme", "cad", "sci", "fre", "soc", "eng", "comp", "math"];

/** Sample weekly timetable for any class. JHS Mathematics lines up with the maths teacher's timetable. */
export function classTimetableFor(classId: string): TimetableSlot[] {
  const offset = classId.split("").reduce((a, ch) => a + ch.charCodeAt(0), 0);
  const isJhs = findClass(classId)?.level === "JHS";
  return DAYS.flatMap((day, d) =>
    [1, 2, 3, 4, 5, 6, 7].map((period) => {
      const maths = mathsTimetable.find((t) => t.day === day && t.period === period && t.classId === classId);
      const rotated = ROTATION[(offset + d * 7 + period) % ROTATION.length];
      // Lower classes get maths every morning; JHS maths comes from the maths teacher's timetable.
      const subjectId = maths ? "math" : !isJhs && period === 1 ? "math" : isJhs && rotated === "math" ? "eng" : rotated;
      return { day, period, classId, subjectId };
    }),
  );
}
