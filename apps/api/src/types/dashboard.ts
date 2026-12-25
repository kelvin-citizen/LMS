import type { z } from 'zod';
import type { searchQuery } from '../modules/admin/dashboard/dashboard.dto';

export type SearchQuery = z.infer<typeof searchQuery>;
