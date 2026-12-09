import type { z } from 'zod';
import type { PERMISSIONS } from '../common/auth/current-user';
import type { forgotPasswordBody, loginBody, setPasswordBody } from '../modules/auth/auth.dto';

export type Role = 'admin' | 'head_teacher' | 'teacher' | 'accountant' | 'support' | 'parent' | 'student';

/** An area of the admin portal a role can be given (see PERMISSIONS). */
export type Permission = (typeof PERMISSIONS)[number];

/** The signed-in person, attached to the request by SessionGuard. */
export interface CurrentUser {
  userId: string;
  sessionId: string;
  role: Role;
  name: string;
  staffId: string | null;
  studentId: string | null;
  guardianId: string | null;
  permissions: Set<Permission>;
}

export type LoginBody = z.infer<typeof loginBody>;
export type ForgotPasswordBody = z.infer<typeof forgotPasswordBody>;
export type SetPasswordBody = z.infer<typeof setPasswordBody>;
