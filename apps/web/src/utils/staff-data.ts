import type { AdminNavGroup, LessonNote, PortalNotification, TimetableSlot } from "@/types/admin";
import { findStaff } from "@/utils/admin-data";

// SAMPLE data for the staff portal UI. The signed-in teacher is fixed until authentication exists;
// after that, everything here comes from the session and the API.

export const CURRENT_TEACHER_ID = "t13";
export const currentTeacher = findStaff(CURRENT_TEACHER_ID)!;

/** Classes this teacher teaches, and which subject. Their own class comes first. */
export const teachingAssignments = [
  { classId: "jhs1", subjectId: "math" },
  { classId: "jhs2", subjectId: "math" },
  { classId: "jhs3", subjectId: "math" },
];
export const myClassId = currentTeacher.classIds[0] ?? null;
export const myTeachingClassIds = [...new Set(teachingAssignments.map((a) => a.classId))];
export const mySubjectIds = [...new Set(teachingAssignments.map((a) => a.subjectId))];

export const staffNav: AdminNavGroup[] = [
  {
    title: "Overview",
    items: [{ label: "Dashboard", href: "/staff", icon: "grid" }],
  },
  {
    title: "Teaching",
    items: [
      { label: "My class", href: "/staff/my-class", icon: "users" },
      { label: "Assignments & tests", href: "/staff/assessments", icon: "edit" },
      { label: "Weekly notes", href: "/staff/weekly-notes", icon: "file" },
      { label: "Lesson plans", href: "/staff/lesson-plans", icon: "book", badge: 1 },
      { label: "Timetable", href: "/staff/timetable", icon: "clock" },
    ],
  },
  {
    title: "Records",
    items: [
      { label: "Attendance", href: "/staff/attendance", icon: "clipboard" },
      { label: "Results", href: "/staff/results", icon: "chart" },
    ],
  },
  {
    title: "School",
    items: [
      { label: "Notices", href: "/staff/notices", icon: "megaphone" },
      { label: "My profile", href: "/staff/profile", icon: "user" },
    ],
  },
];

export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"] as const;
export const DAY_NAMES = { Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday" } as const;

/** School day structure. Sample times: replace with the school's bell schedule. */
export const PERIODS: { period: number; time: string }[] = [
  { period: 1, time: "8:00 – 8:50" },
  { period: 2, time: "8:50 – 9:40" },
  { period: 3, time: "10:10 – 11:00" },
  { period: 4, time: "11:00 – 11:50" },
  { period: 5, time: "11:50 – 12:40" },
  { period: 6, time: "1:20 – 2:10" },
  { period: 7, time: "2:10 – 3:00" },
];
/** Breaks are shown after these periods. */
export const BREAKS: Record<number, { label: string; time: string }> = {
  2: { label: "Break", time: "9:40 – 10:10" },
  5: { label: "Lunch", time: "12:40 – 1:20" },
};

const plan: Record<(typeof DAYS)[number], [number, string][]> = {
  Mon: [[1, "jhs1"], [3, "jhs2"], [6, "jhs3"]],
  Tue: [[2, "jhs3"], [4, "jhs1"], [5, "jhs2"]],
  Wed: [[1, "jhs2"], [3, "jhs1"], [7, "jhs3"]],
  Thu: [[2, "jhs1"], [4, "jhs3"], [6, "jhs2"]],
  Fri: [[1, "jhs3"], [3, "jhs1"], [5, "jhs2"]],
};

export const timetable: TimetableSlot[] = DAYS.flatMap((day) =>
  plan[day].map(([period, classId]) => ({ day, period, classId, subjectId: "math" })),
);

export const lessonNotes: LessonNote[] = [
  {
    id: "ln1",
    week: 13,
    classId: "jhs1",
    subjectId: "math",
    topic: "Ratio and proportion",
    objectives: "Learners can express two quantities as a ratio in simplest form and solve direct proportion problems.",
    activities: "Starter: sharing sweets in a ratio. Group work with recipe cards. Worked examples on the board.",
    resources: "Recipe cards, counters, textbook pp. 84–88.",
    assessment: "Exit ticket: three ratio questions.",
    status: "Approved",
    feedback: "Good use of practical examples.",
    updatedAt: "2026-11-27T16:00:00",
  },
  {
    id: "ln2",
    week: 13,
    classId: "jhs3",
    subjectId: "math",
    topic: "BECE revision: algebraic expressions",
    objectives: "Learners simplify and expand algebraic expressions and factorise simple quadratics.",
    activities: "Past question walkthrough, pair practice, timed mini-test.",
    resources: "BECE past questions 2019–2024.",
    assessment: "Mini-test marked in class.",
    status: "Returned",
    feedback: "Please add the specific past questions you will use and the timing for the mini-test.",
    updatedAt: "2026-11-28T09:30:00",
  },
  {
    id: "ln3",
    week: 14,
    classId: "jhs2",
    subjectId: "math",
    topic: "Revision for end-of-term examination",
    objectives: "Learners review the term's topics: sets, integers and linear equations.",
    activities: "Topic carousel, question bank in groups, individual practice.",
    resources: "Question bank handout.",
    assessment: "Practice paper.",
    status: "Submitted",
    updatedAt: "2026-12-03T18:20:00",
  },
  {
    id: "ln4",
    week: 15,
    classId: "jhs1",
    subjectId: "math",
    topic: "",
    objectives: "",
    activities: "",
    resources: "",
    assessment: "",
    status: "Draft",
    updatedAt: "2026-12-04T20:05:00",
  },
];

export const CURRENT_WEEK = 14;

export const staffNotifications: PortalNotification[] = [
  { id: "sn1", title: "Lesson plan returned", detail: "JHS 3 Mathematics, week 13: see the head teacher's comment", href: "/staff/lesson-plans", at: "2026-11-28T09:30:00", unread: true },
  { id: "sn2", title: "Results due Monday 14 December", detail: "Enter term scores for your classes", href: "/staff/results", at: "2026-11-24T15:45:00", unread: true },
  { id: "sn3", title: "New notice", detail: "Examinations continue 7 – 11 December", href: "/staff/notices", at: "2026-12-01T08:00:00" },
];
