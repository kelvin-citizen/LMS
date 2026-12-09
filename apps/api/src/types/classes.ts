import type { z } from 'zod';
import type { createClass, setClassSubjects, updateClass } from '../modules/admin/classes/classes.dto';

export type CreateClass = z.infer<typeof createClass>;
export type UpdateClass = z.infer<typeof updateClass>;
export type SetClassSubjects = z.infer<typeof setClassSubjects>;
