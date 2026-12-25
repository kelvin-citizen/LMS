import { z } from 'zod';
import { id, required } from '../../../common/zod.pipe';

export const enquiryType = z.enum(['admission', 'school_visit', 'digital_skills']);
export const enquiryStatus = z.enum(['new', 'contacted', 'visit_booked', 'offered', 'closed']);

/** GET /admin/enquiries?type&status&q */
export const listEnquiries = z.object({
  type: enquiryType.optional(),
  status: z.union([enquiryStatus, z.literal('open'), z.literal('all')]).default('open'),
  q: z.string().trim().max(100).optional(),
});

/** PATCH /admin/enquiries/:id */
export const updateEnquiry = z.object({ status: enquiryStatus.optional(), assignedTo: id.nullish() });

/** POST /admin/enquiries/:id/notes */
export const addEnquiryNote = z.object({ body: required(2000) });
