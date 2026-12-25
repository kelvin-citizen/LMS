import { z } from 'zod';
import { id, isoDate, optionalText, page, pageSize, required } from '../../../common/zod.pipe';

export const listStudents = z.object({
  classId: id.optional(),
  status: z.enum(['active', 'withdrawn', 'graduated', 'all']).default('active'),
  feeStatus: z.enum(['paid', 'part_paid', 'owing']).optional(),
  q: z.string().trim().max(100).optional(),
  page,
  pageSize,
});

const guardianFields = z.object({
  title: optionalText(20),
  fullName: required(120),
  phone: required(30),
  email: z.email().nullish().or(z.literal('').transform(() => null)),
  relationship: z.string().trim().max(40).default('Parent'),
  secondContact: optionalText(200),
  address: optionalText(300),
});

export const createStudent = z.object({
  firstName: required(60),
  lastName: required(60),
  gender: z.enum(['female', 'male']),
  dateOfBirth: isoDate,
  classId: id,
  admittedOn: isoDate.optional(),
  medicalNotes: optionalText(2000),
  /** Link an existing guardian (e.g. a sibling's parent) or give new guardian details. */
  guardianId: id.optional(),
  guardian: guardianFields.optional(),
}).refine((v) => v.guardianId || v.guardian, { message: 'Choose an existing guardian or enter new guardian details', path: ['guardian'] });

export const updateStudent = z.object({
  firstName: required(60).optional(),
  lastName: required(60).optional(),
  gender: z.enum(['female', 'male']).optional(),
  dateOfBirth: isoDate.optional(),
  admittedOn: isoDate.optional(),
  medicalNotes: optionalText(2000),
  /** Moves the learner and records the move in their class history. */
  classId: id.optional(),
  status: z.enum(['active', 'withdrawn', 'graduated']).optional(),
  statusNote: optionalText(500),
  leftOn: isoDate.optional(),
  /** Updates the primary guardian. */
  guardian: guardianFields.partial().optional(),
});
