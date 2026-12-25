import { z } from 'zod';
import { id, isoDate, optionalText } from '../../../common/zod.pipe';

export const attendanceMark = z.enum(['present', 'absent', 'late', 'excused']);

/** GET /admin/attendance?classId&date */
export const registerQuery = z.object({ classId: id, date: isoDate });

/** GET /admin/attendance/overview?date */
export const attendanceOverviewQuery = z.object({ date: isoDate });

/** PUT /admin/attendance */
export const saveRegister = z.object({
  classId: id,
  date: isoDate,
  marks: z.array(z.object({ studentId: id, mark: attendanceMark, note: optionalText(300) })).min(1).max(200),
});
