import type { z } from 'zod';
import type { createEnquiry, publicEventsQuery, publicNewsQuery } from '../modules/public/public.dto';

export type PublicNewsQuery = z.infer<typeof publicNewsQuery>;
export type PublicEventsQuery = z.infer<typeof publicEventsQuery>;
export type CreateEnquiry = z.infer<typeof createEnquiry>;
