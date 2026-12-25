import type { AdminNavGroup, Assessment, PortalNotification, Submission, TimetableSlot } from "@/types/admin";
import { findClass, findStaff, students, subjects } from "@/utils/admin-data";
import { sampleAssessments, sampleSubmissions } from "@/utils/learning-data";
import { DAYS, timetable as teacherTimetable } from "@/utils/staff-data";

// SAMPLE data for the student portal UI. The signed-in learner is fixed until authentication exists.

export const currentStudent = students.find((s) => s.classId === "jhs1" && s.status === "Active")!;
export const studentClass = findClass(currentStudent.classId)!;
export const classTeacher = findStaff(studentClass.teacherId);

export const studentNav: AdminNavGroup[] = [
  {
    title: "Overview",
    items: [{ label: "Home", href: "/student", icon: "grid" }],
  },
  {
    title: "Learning",
    items: [
      { label: "Assignments & tests", href: "/student/assessments", icon: "edit", badge: 2 },
      { label: "Weekly notes", href: "/student/notes", icon: "book" },
      { label: "Timetable", href: "/student/timetable", icon: "clock" },
    ],
  },
  {
    title: "Progress",
    items: [
      { label: "My results", href: "/student/results", icon: "chart" },
      { label: "Notices", href: "/student/notices", icon: "megaphone" },
    ],
  },
];

/** Who teaches each subject to this class (sample). */
export const subjectTeachers: Record<string, string> = {
  eng: "t15",
  math: "t13",
  sci: "t14",
  soc: "t12",
  comp: "t16",
  rme: "t12",
  cad: "t10",
  fre: "t17",
};

// Class timetable: Mathematics matches the maths teacher's timetable; other periods rotate.
const ROTATION = ["eng", "sci", "soc", "comp", "eng", "rme", "cad", "sci", "fre", "soc", "eng", "comp"];

export const classTimetable: TimetableSlot[] = DAYS.flatMap((day, d) =>
  [1, 2, 3, 4, 5, 6, 7].map((period) => {
    const maths = teacherTimetable.find((t) => t.day === day && t.period === period && t.classId === currentStudent.classId);
    return {
      day,
      period,
      classId: currentStudent.classId,
      subjectId: maths ? "math" : ROTATION[(d * 7 + period) % ROTATION.length],
    };
  }),
);

export const subjectName = (id: string) => subjects.find((s) => s.id === id)?.name ?? id;
export const teacherFor = (subjectId: string) => findStaff(subjectTeachers[subjectId] ?? "")?.name;

/**
 * This learner's assignments and tests with their own submission for each. A few are fixed so
 * the sample shows every state: to do, handed in and marked, and missed.
 */
export function myWork(base: number): { assessment: Assessment; submission: Submission }[] {
  const list = sampleAssessments(base).filter((a) => a.classId === currentStudent.classId && a.published);
  const subs = sampleSubmissions(list, base);
  const before = (iso: string, hours: number) => new Date(Date.parse(iso) - hours * 3_600_000).toISOString();
  const fixed: Record<string, Partial<Submission>> = {
    as1: { state: "Not started", submittedAt: undefined, score: undefined },
    as2: { state: "Not started", submittedAt: undefined, score: undefined },
    as3: { state: "Not started", submittedAt: undefined, score: undefined },
    as5: { state: "Submitted", score: 17, returned: true, feedback: "Neat Venn diagram. Check question 9 again.", submittedAt: before(list.find((a) => a.id === "as5")!.closesAt, 20) },
    as6: { state: "Submitted", score: 8, returned: true, feedback: "Good work. Watch the signs when subtracting negative numbers.", submittedAt: before(list.find((a) => a.id === "as6")!.closesAt, 30) },
    as7: { state: "Missed", submittedAt: undefined, score: undefined, feedback: undefined, returned: false },
  };
  return list.map((assessment) => ({
    assessment,
    submission: {
      ...(subs.find((s) => s.assessmentId === assessment.id && s.studentId === currentStudent.id) ?? {
        assessmentId: assessment.id,
        studentId: currentStudent.id,
        state: "Not started" as const,
      }),
      ...fixed[assessment.id],
    },
  }));
}

export const studentNotifications: PortalNotification[] = [
  { id: "stn1", title: "New test open", detail: "Mathematics: ratio and proportion quiz", href: "/student/assessments", at: "2026-12-06T08:00:00", unread: true },
  { id: "stn2", title: "Marks returned", detail: "Mathematics: integers test", href: "/student/results", at: "2026-12-02T14:00:00", unread: true },
  { id: "stn3", title: "This week's notes are up", detail: "Week 14 notes from your teachers", href: "/student/notes", at: "2026-11-30T07:30:00" },
];
