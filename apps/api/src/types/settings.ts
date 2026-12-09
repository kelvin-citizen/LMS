import type { z } from 'zod';
import type {
  createAcademicYear,
  editableRole,
  listAccounts,
  setAccountStatus,
  setRolePermissions,
  setStudentAccount,
  termDates,
  updateSettings,
} from '../modules/admin/settings/settings.dto';

export type UpdateSettings = z.infer<typeof updateSettings>;
export type TermDates = z.infer<typeof termDates>;
export type CreateAcademicYear = z.infer<typeof createAcademicYear>;
export type EditableRole = z.infer<typeof editableRole>;
export type SetRolePermissions = z.infer<typeof setRolePermissions>;
export type ListAccounts = z.infer<typeof listAccounts>;
export type SetAccountStatus = z.infer<typeof setAccountStatus>;
export type SetStudentAccount = z.infer<typeof setStudentAccount>;
