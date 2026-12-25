import type { AccountStatus, Id, IsoDate, IsoDateTime, LessonPlanStatus, StaffMember, StaffRole } from "./common";

export interface StaffFilters {
  role?: StaffRole;
  /** Default "all". */
  status?: "active" | "paused" | "all";
  /** Name, email, staff number or phone. */
  q?: string;
}

export interface StaffRow {
  id: Id;
  staffNo: string;
  title: string | null;
  fullName: string;
  role: StaffRole;
  email: string;
  phone: string;
  specialisms: string[];
  joinedOn: IsoDate;
  active: boolean;
  accountStatus: AccountStatus | null;
  lastSignInAt: IsoDateTime | null;
  /** Class names this person is class teacher of. */
  classTeacherOf: string[];
  /** How many class-subjects they teach. */
  subjectClasses: number;
}

export interface StaffDetail extends StaffMember {
  accountStatus: AccountStatus | null;
  lastSignInAt: IsoDateTime | null;
  classTeacherOf: { id: Id; name: string }[];
  teaching: { classId: Id; className: string; subjectId: Id; subject: string }[];
  periodsPerWeek: number;
  lessonPlans: { id: Id; week: number; topic: string; status: LessonPlanStatus; className: string; subject: string }[];
}

export interface CreateStaffInput {
  title?: string | null;
  fullName: string;
  role: StaffRole;
  email: string;
  phone: string;
  specialisms?: string[];
  joinedOn?: IsoDate;
}

export type UpdateStaffInput = Partial<CreateStaffInput>;
