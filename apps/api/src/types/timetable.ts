import type { z } from 'zod';
import type { classTimetableQuery, saveTimetableWeek } from '../modules/admin/timetable/timetable.dto';

export type Day = 'mon' | 'tue' | 'wed' | 'thu' | 'fri';

export interface SlotInput {
  day: Day;
  period: number;
  subjectId: string | null;
}

export type ClassTimetableQuery = z.infer<typeof classTimetableQuery>;
export type SaveTimetableWeek = z.infer<typeof saveTimetableWeek>;
