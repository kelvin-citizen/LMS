import { Injectable } from '@nestjs/common';
import { auditLog } from '../db';
import type { Database, Transaction } from '../types/database';
import type { CurrentUser } from '../types/auth';

/** Writes "who did what" rows. Pass the transaction so the audit row commits with the change. */
@Injectable()
export class AuditService {
  async record(
    db: Database | Transaction,
    actor: Pick<CurrentUser, 'userId'> | null,
    action: string,
    entity: string,
    entityId: string | null,
    changes?: unknown,
  ) {
    await db.insert(auditLog).values({
      actorId: actor?.userId ?? null,
      action,
      entity,
      entityId,
      changes: changes === undefined ? null : (JSON.parse(JSON.stringify(changes)) as object),
    });
  }
}
