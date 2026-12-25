import type { Id, Period, Weekday } from "./common";

/** One lesson in a class's week. */
export interface ClassLesson {
  day: Weekday;
  period: number;
  subjectId: Id;
  subject: string;
  subjectCode: string;
  teacherId: Id | null;
  teacher: string | null;
}

/** One lesson in a teacher's week. */
export interface TeacherLesson {
  day: Weekday;
  period: number;
  classId: Id;
  className: string;
  subject: string;
}

export interface ClassTimetable {
  termId: Id;
  periods: Period[];
  slots: ClassLesson[];
}

export interface TeacherTimetable {
  termId: Id;
  periods: Period[];
  slots: TeacherLesson[];
}

/** A slot to save. subjectId null = free period. */
export interface TimetableSlotInput {
  day: Weekday;
  period: number;
  subjectId: Id | null;
}

export interface SaveTimetableResult {
  saved: number;
  slots: ClassLesson[];
}

/** Returned in a 409 when a teacher would be in two classes at once. */
export interface TimetableClash {
  day: Weekday;
  period: number;
  teacher: string;
  otherClass: string;
}
