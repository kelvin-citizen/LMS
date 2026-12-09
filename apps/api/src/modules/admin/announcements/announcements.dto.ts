import { z } from 'zod';
import { required } from '../../../common/zod.pipe';

export const announcementAudience = z.enum(['everyone', 'parents', 'staff', 'jhs']);

/** GET /admin/announcements?status */
export const listAnnouncements = z.object({ status: z.enum(['published', 'draft', 'all']).default('all') });

/** POST /admin/announcements */
export const createAnnouncement = z.object({
  title: required(200),
  body: required(5000),
  audience: announcementAudience,
  pinned: z.boolean().default(false),
  publish: z.boolean().default(false),
});

/** PATCH /admin/announcements/:id */
export const updateAnnouncement = z.object({
  title: required(200).optional(),
  body: required(5000).optional(),
  audience: announcementAudience.optional(),
  pinned: z.boolean().optional(),
});
