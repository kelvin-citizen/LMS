import { z } from 'zod';
import { PERMISSIONS } from '../../../common/auth/current-user';
import { isoDate, optionalText, required } from '../../../common/zod.pipe';

/** PATCH /admin/settings */
export const updateSettings = z.object({
  schoolName: required(200).optional(),
  motto: optionalText(200),
  officePhone: optionalText(40),
  officeEmail: z.email().nullish(),
  address: optionalText(400),
  reportCardFooter: optionalText(500),
  notifyNewEnquiry: z.boolean().optional(),
  notifyAbsenceSms: z.boolean().optional(),
  notifyFeeReminders: z.boolean().optional(),
  notifyResultsReady: z.boolean().optional(),
});

/** PATCH /admin/terms/:id (also each term inside a new academic year) */
export const termDates = z.object({ startsOn: isoDate.nullish(), endsOn: isoDate.nullish() });

/** POST /admin/academic-years */
export const createAcademicYear = z
  .object({
    name: z.string().trim().regex(/^\d{4}\/\d{4}$/, 'Use the form 2027/2028'),
    startsOn: isoDate,
    endsOn: isoDate,
    terms: z.object({ first: termDates, second: termDates, third: termDates }).partial().optional(),
  })
  .refine((y) => y.endsOn > y.startsOn, { message: 'The year ends before it starts', path: ['endsOn'] });

/** Roles whose admin-portal permissions can be changed (administrators can open everything). */
export const editableRole = z.enum(['head_teacher', 'teacher', 'accountant', 'support']);

/** PUT /admin/roles/:role/permissions */
export const setRolePermissions = z.object({ permissions: z.array(z.enum(PERMISSIONS)).max(PERMISSIONS.length) });

/** GET /admin/accounts?role&status&q */
export const listAccounts = z.object({ role: z.enum(['admin', 'head_teacher', 'teacher', 'accountant', 'support', 'parent', 'student']).optional(), status: z.enum(['invited', 'active', 'paused']).optional(), q: z.string().trim().max(100).optional() });

/** PATCH /admin/accounts/:id */
export const setAccountStatus = z.object({ status: z.enum(['active', 'paused']) });

/** PUT /admin/accounts/student/:studentId */
export const setStudentAccount = z.object({ password: z.string().min(8, 'Use at least 8 characters').max(200) });
