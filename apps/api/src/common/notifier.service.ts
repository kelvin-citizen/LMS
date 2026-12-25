import { Injectable } from '@nestjs/common';
import { inArray } from 'drizzle-orm';
import { notifications, users } from '../db';
import type { Database, Transaction } from '../types/database';

/** Adds items to the notification bell. */
@Injectable()
export class NotifierService {
  async notify(db: Database | Transaction, userIds: (string | null | undefined)[], item: { title: string; detail?: string; href: string }) {
    const ids = [...new Set(userIds.filter((id): id is string => !!id))];
    if (ids.length === 0) return;
    await db.insert(notifications).values(ids.map((userId) => ({ userId, ...item })));
  }

  /** Everyone with an admin-portal role (admin, head teacher, accountant). */
  async notifyAdmins(db: Database | Transaction, item: { title: string; detail?: string; href: string }, roles: ('admin' | 'head_teacher' | 'accountant')[] = ['admin', 'head_teacher']) {
    const rows = await db.select({ id: users.id }).from(users).where(inArray(users.role, roles));
    await this.notify(db, rows.map((r) => r.id), item);
  }
}
