import { z } from 'zod';
import { isoDate, optionalText, required } from '../../common/zod.pipe';

/** GET /public/news?category&limit */
export const publicNewsQuery = z.object({ category: z.enum(['school_news', 'events', 'achievements', 'digital_skills']).optional(), limit: z.coerce.number().int().min(1).max(50).default(12) });

/** GET /public/events?from */
export const publicEventsQuery = z.object({ from: isoDate.optional() });

/** POST /public/enquiries */
export const createEnquiry = z
  .object({
    type: z.enum(['admission', 'school_visit', 'digital_skills']),
    name: required(120),
    email: z.email().nullish().or(z.literal('').transform(() => null)),
    phone: optionalText(30),
    detail: required(300),
    message: optionalText(2000),
    /** Hidden field on the form. People leave it empty; spam bots fill it in. */
    website: z.string().max(200).optional(),
  })
  .refine((e) => e.email || e.phone, { message: 'Give an email or a phone number', path: ['phone'] });
