import { z } from 'zod';
import { isoDate, optionalText, required } from '../../../common/zod.pipe';

export const staffRole = z.enum(['admin', 'head_teacher', 'teacher', 'accountant', 'support']);

/** GET /admin/staff?role&status&q */
export const listStaff = z.object({
  role: staffRole.optional(),
  status: z.enum(['active', 'paused', 'all']).default('all'),
  q: z.string().trim().max(100).optional(),
});

/** POST /admin/staff */
export const createStaff = z.object({
  title: optionalText(20),
  fullName: required(120),
  role: staffRole,
  email: z.email(),
  phone: required(30),
  specialisms: z.array(z.string().trim().min(1).max(60)).max(10).default([]),
  joinedOn: isoDate.optional(),
});

/** PATCH /admin/staff/:id */
export const updateStaff = createStaff.partial();

/** POST /admin/staff/:id/pause */
export const pauseStaff = z.object({ reason: optionalText(300) });
