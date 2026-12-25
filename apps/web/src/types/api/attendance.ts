import type { AttendanceMark, Gender, Id, IsoDate } from "./common";

/** One class on the attendance overview for a day. */
export interface AttendanceOverviewRow {
  classId: Id;
  name: string;
  size: number;
  taken: boolean;
  present: number;
  absent: number;
  late: number;
  excused: number;
}

export interface RegisterStudent {
  studentId: Id;
  admissionNo: string;
  firstName: string;
  lastName: string;
  gender: Gender;
  /** null = not marked yet. */
  mark: AttendanceMark | null;
  note: string | null;
  termPercent: number | null;
}

export interface Register {
  classId: Id;
  date: IsoDate;
  taken: boolean;
  students: RegisterStudent[];
}

export interface AttendanceMarkInput {
  studentId: Id;
  mark: AttendanceMark;
  note?: string | null;
}

export interface SaveRegisterInput {
  classId: Id;
  /** Not in the future, not a weekend, not before the term started. */
  date: IsoDate;
  marks: AttendanceMarkInput[];
}
