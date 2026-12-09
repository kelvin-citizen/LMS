import type { ClassRecord, Id, SchoolLevel } from "./common";
import type { StudentRow } from "./students";
import type { ClassLesson } from "./timetable";

export interface ClassRow {
  id: Id;
  code: string;
  name: string;
  level: SchoolLevel;
  room: string;
  capacity: number;
  sortOrder: number;
  classTeacherId: Id | null;
  classTeacher: string | null;
  size: number;
  girls: number;
  boys: number;
}

export interface SubjectTeacher {
  subjectId: Id;
  code: string;
  subject: string;
  teacherId: Id | null;
  teacher: string | null;
}

/** Class page: details, roster, subject teachers and timetable. */
export interface ClassDetail extends ClassRecord {
  classTeacher: { id: Id; name: string } | null;
  students: StudentRow[];
  subjects: SubjectTeacher[];
  timetable: ClassLesson[];
}

export interface CreateClassInput {
  /** Letters, numbers and dashes, e.g. "jhs1". */
  code: string;
  name: string;
  level: SchoolLevel;
  room: string;
  capacity: number;
  classTeacherId?: Id | null;
  sortOrder?: number;
}

export type UpdateClassInput = Partial<CreateClassInput>;

export interface ClassSubjectInput {
  subjectId: Id;
  teacherId: Id | null;
}
