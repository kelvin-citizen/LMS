import { z } from 'zod';
import { id, required } from '../../../common/zod.pipe';

export const classLevel = z.enum(['creche_nursery', 'kindergarten', 'primary', 'jhs']);

/** POST /admin/classes */
export const createClass = z.object({
  code: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{1,20}$/, 'Letters, numbers and dashes only'),
  name: required(60),
  level: classLevel,
  room: required(60),
  capacity: z.coerce.number().int().min(1).max(200),
  classTeacherId: id.nullish(),
  sortOrder: z.coerce.number().int().min(0).max(1000).optional(),
});

/** PATCH /admin/classes/:id */
export const updateClass = createClass.partial().extend({ archived: z.boolean().optional() });

/** PUT /admin/classes/:id/subjects */
export const setClassSubjects = z.object({ subjects: z.array(z.object({ subjectId: id, teacherId: id.nullable() })).max(30) });
