import { sql, type SQL } from 'drizzle-orm';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';

/** `first last` as one SQL expression, for selects and searching. */
export const fullName = (first: AnyPgColumn, last: AnyPgColumn): SQL<string> => sql<string>`${first} || ' ' || ${last}`;

/** Escape % and _ so user search text is matched literally inside ILIKE. */
export const like = (q: string) => `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
