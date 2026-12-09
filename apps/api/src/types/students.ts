import type { z } from 'zod';
import type { createStudent, listStudents, updateStudent } from '../modules/admin/students/students.dto';

export type ListStudents = z.infer<typeof listStudents>;
export type CreateStudent = z.infer<typeof createStudent>;
export type UpdateStudent = z.infer<typeof updateStudent>;

/** One row of the students list and CSV export. */
export type StudentRow = {
  id: string;
  admissionNo: string;
  firstName: string;
  lastName: string;
  gender: 'female' | 'male';
  dateOfBirth: string;
  status: 'active' | 'withdrawn' | 'graduated';
  classId: string | null;
  className: string | null;
  guardianName: string | null;
  guardianPhone: string | null;
  feeStatus: 'paid' | 'part_paid' | 'owing' | null;
  balancePesewas: number | null;
  attendancePercent: number | null;
};
