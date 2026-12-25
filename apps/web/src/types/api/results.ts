import type { GradeBand, Id, IsoDate, IsoDateTime, SchoolSettings, Student, TermAttendance, TermName } from "./common";

export interface ScoreSheetRow {
  studentId: Id;
  admissionNo: string;
  firstName: string;
  lastName: string;
  /** Out of 30. */
  classScore: number | null;
  /** Out of 70. */
  examScore: number | null;
  total: number | null;
  /** Grade, remark and position appear once both scores are in. */
  grade: number | null;
  remark: string | null;
  position: number | null;
}

export interface ScoreSheet {
  termId: Id;
  rows: ScoreSheetRow[];
  /** Learners with both scores entered. */
  entered: number;
  classAverage: number | null;
  gradeBands: GradeBand[];
}

export interface ScoreInput {
  studentId: Id;
  /** 0–30, or null while still being marked. */
  classScore: number | null;
  /** 0–70, or null while still being marked. */
  examScore: number | null;
}

export interface SaveScoresInput {
  classId: Id;
  subjectId: Id;
  termId?: Id;
  rows: ScoreInput[];
}

export interface ReportCardRemarks {
  studentId: Id;
  termId: Id;
  classId: Id;
  classTeacherRemark: string | null;
  headTeacherRemark: string | null;
  promotedToClassId: Id | null;
  nextTermBegins: IsoDate | null;
  releasedAt: IsoDateTime | null;
  updatedAt: IsoDateTime;
}

export interface ReportCard {
  school: SchoolSettings;
  student: Student & { className: string | null };
  term: { id: Id; name: TermName; startsOn: IsoDate | null; endsOn: IsoDate | null; year: string };
  classSize: number;
  subjects: {
    subject: string;
    classScore: number | null;
    examScore: number | null;
    total: number | null;
    grade: number | null;
    remark: string | null;
    position: number | null;
  }[];
  totalScore: number;
  average: number | null;
  overallPosition: number | null;
  attendance: TermAttendance | null;
  remarks: ReportCardRemarks | null;
}

export interface RemarksInput {
  termId?: Id;
  classTeacherRemark?: string | null;
  headTeacherRemark?: string | null;
  promotedToClassId?: Id | null;
  nextTermBegins?: IsoDate | null;
}
