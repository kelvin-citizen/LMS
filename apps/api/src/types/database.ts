import type { createDb } from '../db/client';

export type Database = ReturnType<typeof createDb>['db'];
/** The object passed to db.transaction(async (tx) => …). */
export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];
