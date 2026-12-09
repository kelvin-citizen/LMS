import type { z } from 'zod';
import type { attendanceOverviewQuery, registerQuery, saveRegister } from '../modules/admin/attendance/attendance.dto';

export type RegisterQuery = z.infer<typeof registerQuery>;
export type AttendanceOverviewQuery = z.infer<typeof attendanceOverviewQuery>;
export type SaveRegister = z.infer<typeof saveRegister>;
