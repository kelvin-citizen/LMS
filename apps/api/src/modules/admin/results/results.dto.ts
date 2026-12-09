import { z } from 'zod';
import { id, isoDate, optionalText } from '../../../common/zod.pipe';

const score = (max: number) => z.coerce.number().int().min(0).max(max).nullable();

/** GET /admin/results?classId&subjectId&termId */
export const resultsSheetQuery = z.object({ classId: id, subjectId: id, termId: id.optional() });

/** PUT /admin/results */
export const saveResults = z.object({
  classId: id,
  subjectId: id,
  termId: id.optional(),
  rows: z.array(z.object({ studentId: id, classScore: score(30), examScore: score(70) })).min(1).max(200),
});

/** GET /admin/students/:id/report-card?termId */
export const reportCardQuery = z.object({ termId: id.optional() });

/** PATCH /admin/report-cards/:studentId */
export const saveReportCardRemarks = z.object({
  termId: id.optional(),
  classTeacherRemark: optionalText(1000),
  headTeacherRemark: optionalText(1000),
  promotedToClassId: id.nullish(),
  nextTermBegins: isoDate.nullish(),
});

/** POST /admin/report-cards/release */
export const releaseReportCards = z.object({ classId: id, termId: id.optional() });
