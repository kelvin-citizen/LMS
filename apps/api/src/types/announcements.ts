import type { z } from 'zod';
import type { createAnnouncement, listAnnouncements, updateAnnouncement } from '../modules/admin/announcements/announcements.dto';

export type ListAnnouncements = z.infer<typeof listAnnouncements>;
export type CreateAnnouncement = z.infer<typeof createAnnouncement>;
export type UpdateAnnouncement = z.infer<typeof updateAnnouncement>;
