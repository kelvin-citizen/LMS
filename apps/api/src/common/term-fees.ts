import { sql } from 'drizzle-orm';
import type { Database, Transaction } from '../types/database';

/**
 * Bill learners for a term: every active learner (or just `studentIds`) without a fee row for the
 * term gets one at their class level's scheduled amount. Safe to run again; existing rows (which
 * may carry a discount) are left alone. Returns how many rows were created.
 */
export async function ensureTermFees(db: Database | Transaction, termId: string, studentIds?: string[]): Promise<number> {
  const only = studentIds?.length
    ? sql`and s.id in (${sql.join(studentIds.map((id) => sql`${id}::uuid`), sql`, `)})`
    : sql``;
  const result = await db.execute(sql`
    insert into student_term_fees (student_id, term_id, amount_pesewas)
    select s.id, ${termId}::uuid, fs.amount_pesewas
    from students s
    join classes c on c.id = s.class_id
    join fee_schedules fs on fs.term_id = ${termId}::uuid and fs.level = c.level
    where s.status = 'active' ${only}
    on conflict (student_id, term_id) do nothing
  `);
  return result.rowCount ?? 0;
}
