import type { AcademicYear, AccountStatus, EditableRole, Id, IsoDate, IsoDateTime, Permission, Role, SchoolSettings, Term } from "./common";

export type UpdateSettingsInput = Partial<Omit<SchoolSettings, "id" | "updatedAt">>;

export interface AcademicYearWithTerms extends AcademicYear {
  /** First, second, third. */
  terms: Term[];
}

export interface TermDatesInput {
  startsOn?: IsoDate | null;
  endsOn?: IsoDate | null;
}

export interface CreateYearInput {
  /** "2027/2028" */
  name: string;
  startsOn: IsoDate;
  endsOn: IsoDate;
  terms?: { first?: TermDatesInput; second?: TermDatesInput; third?: TermDatesInput };
}

export interface MakeCurrentResult extends Term {
  /** How many learners were billed for the term. */
  billed: number;
}

export interface RolesSettings {
  /** Every permission there is. */
  permissions: Permission[];
  /** The admin role always has everything and is not listed. */
  roles: { role: EditableRole; permissions: Permission[] }[];
}

export interface AccountFilters {
  role?: Role;
  status?: AccountStatus;
  q?: string;
}

export interface AccountRow {
  id: Id;
  role: Role;
  status: AccountStatus;
  email: string | null;
  phone: string | null;
  /** Learners sign in with their admission number. */
  loginCode: string | null;
  lastSignInAt: IsoDateTime | null;
  createdAt: IsoDateTime;
  name: string | null;
  staffId: Id | null;
  studentId: Id | null;
  guardianId: Id | null;
}

export interface StudentAccountResult {
  userId: Id;
  /** The learner signs in with this (their admission number). */
  loginCode: string;
}

export interface GuardianAccountResult {
  userId: Id;
  message: string;
  /** Only when the guardian has no email: text this link to them. It works once, for 7 days. */
  setupLink?: string;
}
