import type { z } from 'zod';
import type { approveLessonPlan, listLessonPlans, returnLessonPlan } from '../modules/admin/lesson-plans/lesson-plans.dto';

/** One section of a teacher's weekly note (weekly_notes.sections). */
export type NoteSection = { heading: string; body: string };

export type ListLessonPlans = z.infer<typeof listLessonPlans>;
export type ApproveLessonPlan = z.infer<typeof approveLessonPlan>;
export type ReturnLessonPlan = z.infer<typeof returnLessonPlan>;
