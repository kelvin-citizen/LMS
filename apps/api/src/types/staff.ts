import type { z } from 'zod';
import type { createStaff, listStaff, pauseStaff, updateStaff } from '../modules/admin/staff/staff.dto';

export type ListStaff = z.infer<typeof listStaff>;
export type CreateStaff = z.infer<typeof createStaff>;
export type UpdateStaff = z.infer<typeof updateStaff>;
export type PauseStaff = z.infer<typeof pauseStaff>;
