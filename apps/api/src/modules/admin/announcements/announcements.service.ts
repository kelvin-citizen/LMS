import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { and, desc, eq, isNotNull, isNull, sql } from 'drizzle-orm';
import { AuditService } from '../../../common/audit.service';
import { DatabaseService } from '../../../database/database.service';
import { announcements, staff } from '../../../db';
import type { CreateAnnouncement, ListAnnouncements, UpdateAnnouncement } from '../../../types/announcements';
import type { CurrentUser } from '../../../types/auth';

/** Notices shown in the staff, student and parent portals. */
@Injectable()
export class AnnouncementsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly audit: AuditService,
  ) {}

  private get db() {
    return this.database.db;
  }

  list(q: ListAnnouncements) {
    return this.db
      .select({
        id: announcements.id,
        title: announcements.title,
        body: announcements.body,
        audience: announcements.audience,
        pinned: announcements.pinned,
        publishedAt: announcements.publishedAt,
        createdAt: announcements.createdAt,
        author: sql<string | null>`nullif(concat_ws(' ', ${staff.title}, ${staff.fullName}), '')`,
      })
      .from(announcements)
      .leftJoin(staff, eq(staff.id, announcements.authorId))
      .where(q.status === 'all' ? undefined : q.status === 'published' ? isNotNull(announcements.publishedAt) : isNull(announcements.publishedAt))
      .orderBy(desc(announcements.pinned), sql`${announcements.publishedAt} desc nulls first`, desc(announcements.createdAt));
  }

  async create(body: CreateAnnouncement, actor: CurrentUser) {
    const { publish, ...fields } = body;
    const [a] = await this.db
      .insert(announcements)
      .values({ ...fields, authorId: actor.staffId, publishedAt: publish ? new Date() : null })
      .returning();
    await this.audit.record(this.db, actor, 'announcement.create', 'announcements', a.id, body);
    return a;
  }

  async update(annId: string, body: UpdateAnnouncement, actor: CurrentUser) {
    const [a] = await this.db.update(announcements).set(body).where(eq(announcements.id, annId)).returning();
    if (!a) throw new NotFoundException('Announcement not found');
    await this.audit.record(this.db, actor, 'announcement.update', 'announcements', annId, body);
    return a;
  }

  async publish(annId: string, actor: CurrentUser) {
    const [a] = await this.db
      .update(announcements)
      .set({ publishedAt: sql`coalesce(${announcements.publishedAt}, now())` })
      .where(eq(announcements.id, annId))
      .returning();
    if (!a) throw new NotFoundException('Announcement not found');
    await this.audit.record(this.db, actor, 'announcement.publish', 'announcements', annId);
    return a;
  }

  async unpublish(annId: string, actor: CurrentUser) {
    const [a] = await this.db.update(announcements).set({ publishedAt: null }).where(eq(announcements.id, annId)).returning();
    if (!a) throw new NotFoundException('Announcement not found');
    await this.audit.record(this.db, actor, 'announcement.unpublish', 'announcements', annId);
    return a;
  }

  /** Drafts only; a published notice is unpublished instead, so there is a record of it. */
  async remove(annId: string, actor: CurrentUser) {
    const [a] = await this.db
      .delete(announcements)
      .where(and(eq(announcements.id, annId), isNull(announcements.publishedAt)))
      .returning({ id: announcements.id });
    if (!a) throw new BadRequestException('Only drafts can be deleted. Unpublish it first.');
    await this.audit.record(this.db, actor, 'announcement.delete', 'announcements', annId);
  }
}
