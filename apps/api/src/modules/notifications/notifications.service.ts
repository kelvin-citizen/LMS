import { Injectable } from '@nestjs/common';
import { and, desc, eq, isNull, sql } from 'drizzle-orm';
import { DatabaseService } from '../../database/database.service';
import { notifications } from '../../db';
import type { CurrentUser } from '../../types/auth';

/** The bell, in every portal: the signed-in user's own notifications. */
@Injectable()
export class NotificationsService {
  constructor(private readonly database: DatabaseService) {}

  private get db() {
    return this.database.db;
  }

  async list(user: CurrentUser) {
    const items = await this.db.select().from(notifications).where(eq(notifications.userId, user.userId)).orderBy(desc(notifications.createdAt)).limit(30);
    return { unread: items.filter((n) => !n.readAt).length, items };
  }

  async markRead(id: string, user: CurrentUser) {
    await this.db.update(notifications).set({ readAt: sql`now()` }).where(and(eq(notifications.id, id), eq(notifications.userId, user.userId), isNull(notifications.readAt)));
  }

  async markAllRead(user: CurrentUser) {
    await this.db.update(notifications).set({ readAt: sql`now()` }).where(and(eq(notifications.userId, user.userId), isNull(notifications.readAt)));
  }
}
