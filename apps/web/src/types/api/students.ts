import type {
  CurrentTerm,
  FeeBalance,
  FeeStatus,
  Gender,
  Guardian,
  Id,
  IsoDate,
  PageQuery,
  Payment,
  SchoolLevel,
  Student,
  StudentStatus,
  TermAttendance,
} from "./common";

export interface StudentFilters extends PageQuery {
  classId?: Id;
  /** Default "active". */
  status?: StudentStatus | "all";
  feeStatus?: FeeStatus;
  /** Name, admission number, guardian name or phone. */
  q?: string;
}

/** One row of the Students list (and the learner picker). */
export interface StudentRow {
  id: Id;
  admissionNo: string;
  firstName: string;
  lastName: string;
  gender: Gender;
  dateOfBirth: IsoDate;
  status: StudentStatus;
  classId: Id | null;
  className: string | null;
  guardianName: string | null;
  guardianPhone: string | null;
  feeStatus: FeeStatus | null;
  balancePesewas: number | null;
  attendancePercent: number | null;
}

export interface StudentResultRow {
  subjectId: Id;
  subject: string;
  classScore: number | null;
  examScore: number | null;
  total: number | null;
  grade: number | null;
  remark: string | null;
  position: number | null;
}

/** Everything on the student page. */
export interface StudentDetail extends Student {
  class: { id: Id; name: string | null; level: SchoolLevel | null } | null;
  classTeacher: { id: Id; name: string } | null;
  guardians: (Guardian & { relationship: string; isPrimary: boolean })[];
  term: Pick<CurrentTerm, "id" | "label" | "academicYear">;
  fees: FeeBalance | null;
  attendance: TermAttendance | null;
  results: StudentResultRow[];
  average: number | null;
  payments: Payment[];
}

export interface GuardianInput {
  title?: string | null;
  fullName: string;
  phone: string;
  email?: string | null;
  /** Default "Parent". */
  relationship?: string;
  secondContact?: string | null;
  address?: string | null;
}

export interface CreateStudentInput {
  firstName: string;
  lastName: string;
  gender: Gender;
  dateOfBirth: IsoDate;
  classId: Id;
  admittedOn?: IsoDate;
  medicalNotes?: string | null;
  /** Link an existing guardian (e.g. a sibling's parent)… */
  guardianId?: Id;
  /** …or give new guardian details. One of the two is required. */
  guardian?: GuardianInput;
}

export interface UpdateStudentInput {
  firstName?: string;
  lastName?: string;
  gender?: Gender;
  dateOfBirth?: IsoDate;
  admittedOn?: IsoDate;
  medicalNotes?: string | null;
  /** Moves the learner and records the move in their class history. */
  classId?: Id;
  status?: StudentStatus;
  statusNote?: string | null;
  leftOn?: IsoDate;
  /** Updates the primary guardian. */
  guardian?: Partial<GuardianInput>;
}
