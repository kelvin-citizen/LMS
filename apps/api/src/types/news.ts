import type { z } from 'zod';
import type { createCalendarEvent, createNewsPost, listCalendarEvents, listNewsPosts, updateCalendarEvent, updateNewsPost } from '../modules/admin/news/news.dto';

export type ListNewsPosts = z.infer<typeof listNewsPosts>;
export type CreateNewsPost = z.infer<typeof createNewsPost>;
export type UpdateNewsPost = z.infer<typeof updateNewsPost>;
export type ListCalendarEvents = z.infer<typeof listCalendarEvents>;
export type CreateCalendarEvent = z.infer<typeof createCalendarEvent>;
export type UpdateCalendarEvent = z.infer<typeof updateCalendarEvent>;
