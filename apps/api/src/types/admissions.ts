import type { z } from 'zod';
import type { addEnquiryNote, listEnquiries, updateEnquiry } from '../modules/admin/admissions/admissions.dto';

export type ListEnquiries = z.infer<typeof listEnquiries>;
export type UpdateEnquiry = z.infer<typeof updateEnquiry>;
export type AddEnquiryNote = z.infer<typeof addEnquiryNote>;
