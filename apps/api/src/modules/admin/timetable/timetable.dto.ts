import { z } from 'zod';
import { id } from '../../../common/zod.pipe';

/** GET /admin/timetable?classId&termId */
export const classTimetableQuery = z.object({ classId: id, termId: id.optional() });

/** PUT /admin/timetable/:classId */
export const saveTimetableWeek = z.object({
  termId: id.optional(),
  slots: z
    .array(z.object({ day: z.enum(['mon', 'tue', 'wed', 'thu', 'fri']), period: z.coerce.number().int().min(1).max(12), subjectId: id.nullable() }))
    .max(60),
});
