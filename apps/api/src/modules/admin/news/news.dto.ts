import { z } from 'zod';
import { id, isoDate, isoDateTime, optionalText, required } from '../../../common/zod.pipe';

export const newsCategory = z.enum(['school_news', 'events', 'achievements', 'digital_skills']);
export const newsStatus = z.enum(['draft', 'scheduled', 'published']);

/** POST /admin/news */
export const createNewsPost = z
  .object({
    title: required(200),
    slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]+$/, 'Lowercase letters, numbers and dashes').max(80).optional(),
    category: newsCategory,
    excerpt: required(400),
    body: required(50_000),
    coverFileId: id.nullish(),
    coverPath: optionalText(300),
    status: newsStatus.default('draft'),
    publishAt: isoDateTime.nullish(),
    featured: z.boolean().default(false),
  })
  .refine((p) => p.status !== 'scheduled' || !!p.publishAt, { message: 'Choose when to publish', path: ['publishAt'] });

/** PATCH /admin/news/:id */
export const updateNewsPost = z.object({
  title: required(200).optional(),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]+$/).max(80).optional(),
  category: newsCategory.optional(),
  excerpt: required(400).optional(),
  body: required(50_000).optional(),
  coverFileId: id.nullish(),
  coverPath: optionalText(300),
  status: newsStatus.optional(),
  publishAt: isoDateTime.nullish(),
  featured: z.boolean().optional(),
});

/** GET /admin/news?status&category&q */
export const listNewsPosts = z.object({ status: newsStatus.optional(), category: newsCategory.optional(), q: z.string().trim().max(100).optional() });

export const calendarKind = z.enum(['academic', 'event', 'holiday', 'meeting']);

/** POST /admin/calendar-events */
export const createCalendarEvent = z
  .object({ date: isoDate, endDate: isoDate.nullish(), title: required(200), description: optionalText(1000), kind: calendarKind.default('event'), isPublic: z.boolean().default(false), termId: id.nullish() })
  .refine((e) => !e.endDate || e.endDate >= e.date, { message: 'The end date is before the start date', path: ['endDate'] });

/** PATCH /admin/calendar-events/:id */
export const updateCalendarEvent = z.object({ date: isoDate.optional(), endDate: isoDate.nullish(), title: required(200).optional(), description: optionalText(1000), kind: calendarKind.optional(), isPublic: z.boolean().optional(), termId: id.nullish() });

/** GET /admin/calendar-events?from&to&kind */
export const listCalendarEvents = z.object({ from: isoDate.optional(), to: isoDate.optional(), kind: calendarKind.optional() });
