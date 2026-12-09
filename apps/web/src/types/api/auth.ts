import type { Id, IsoDateTime, Permission, Role } from "./common";

export interface LoginInput {
  /** Email (staff), phone (parents) or admission number (learners). */
  identifier: string;
  password: string;
}

export interface LoginResponse {
  /** Also set as the httpOnly `lms_session` cookie; returned so a server can forward it. */
  token: string;
  expiresAt: IsoDateTime;
  role: Role;
  /** Where to send the person after sign-in: "/admin", "/staff", "/student" or "/parents". */
  portal: string;
}

export interface Me {
  name: string;
  role: Role;
  portal: string;
  staffId: Id | null;
  studentId: Id | null;
  /** "all" for administrators. */
  permissions: Permission[] | "all";
}

export interface SetPasswordInput {
  /** The token from the invite or reset link. */
  token: string;
  /** At least 10 characters. */
  password: string;
}
