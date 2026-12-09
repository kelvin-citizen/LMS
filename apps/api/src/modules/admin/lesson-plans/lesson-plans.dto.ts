import { z } from 'zod';
import { id, optionalText, required } from '../../../common/zod.pipe';

/** GET /admin/lesson-plans?status&teacherId&classId&week&q */
export const listLessonPlans = z.object({
  status: z.enum(['submitted', 'approved', 'returned', 'all']).default('submitted'),
  teacherId: id.optional(),
  classId: id.optional(),
  week: z.coerce.number().int().min(1).max(20).optional(),
  q: z.string().trim().max(100).optional(),
});

/** POST /admin/lesson-plans/:id/approve */
export const approveLessonPlan = z.object({ feedback: optionalText(2000) });

/** POST /admin/lesson-plans/:id/return */
export const returnLessonPlan = z.object({ feedback: required(2000) });
