import { Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, desc, eq, gte, ilike, lte, or, sql, type SQL } from 'drizzle-orm';
import { AuditService } from '../../../common/audit.service';
import { like } from '../../../common/format';
import { DatabaseService } from '../../../database/database.service';
import { calendarEvents, newsPosts, staff } from '../../../db';
import type { CurrentUser } from '../../../types/auth';
import type { CreateCalendarEvent, CreateNewsPost, ListCalendarEvents, ListNewsPosts, UpdateCalendarEvent, UpdateNewsPost } from '../../../types/news';

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

/** Website news posts and the term calendar. */
@Injectable()
export class NewsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly audit: AuditService,
  ) {}

  private get db() {
    return this.database.db;
  }

  list(f: ListNewsPosts) {
    const where: (SQL | undefined)[] = [f.status ? eq(newsPosts.status, f.status) : undefined, f.category ? eq(newsPosts.category, f.category) : undefined];
    if (f.q) where.push(or(ilike(newsPosts.title, like(f.q)), ilike(newsPosts.excerpt, like(f.q))));
    return this.db
      .select({
        id: newsPosts.id,
        title: newsPosts.title,
        slug: newsPosts.slug,
        category: newsPosts.category,
        excerpt: newsPosts.excerpt,
        coverPath: newsPosts.coverPath,
        status: newsPosts.status,
        publishAt: newsPosts.publishAt,
        featured: newsPosts.featured,
        updatedAt: newsPosts.updatedAt,
        author: sql<string | null>`nullif(concat_ws(' ', ${staff.title}, ${staff.fullName}), '')`,
      })
      .from(newsPosts)
      .leftJoin(staff, eq(staff.id, newsPosts.authorId))
      .where(and(...where))
      .orderBy(desc(newsPosts.updatedAt));
  }

  async get(postId: string) {
    const [p] = await this.db.select().from(newsPosts).where(eq(newsPosts.id, postId));
    if (!p) throw new NotFoundException('Post not found');
    return p;
  }

  async create(body: CreateNewsPost, actor: CurrentUser) {
    const [p] = await this.db
      .insert(newsPosts)
      .values({
        ...body,
        slug: body.slug || slugify(body.title),
        publishAt: body.status === 'published' ? new Date(body.publishAt ?? Date.now()) : body.publishAt ? new Date(body.publishAt) : null,
        authorId: actor.staffId,
      })
      .returning();
    await this.audit.record(this.db, actor, 'news.create', 'news_posts', p.id, { title: body.title, status: body.status });
    return p;
  }

  async update(postId: string, body: UpdateNewsPost, actor: CurrentUser) {
    const { publishAt, ...rest } = body;
    const changes: Partial<typeof newsPosts.$inferInsert> = { ...rest };
    if (publishAt !== undefined) changes.publishAt = publishAt ? new Date(publishAt) : null;
    if (body.status === 'published' && publishAt === undefined) changes.publishAt = sql`coalesce(${newsPosts.publishAt}, now())` as unknown as Date;
    const [p] = await this.db.update(newsPosts).set(changes).where(eq(newsPosts.id, postId)).returning();
    if (!p) throw new NotFoundException('Post not found');
    await this.audit.record(this.db, actor, 'news.update', 'news_posts', postId, { ...body, body: body.body ? '(edited)' : undefined });
    return p;
  }

  async remove(postId: string, actor: CurrentUser) {
    const [p] = await this.db.delete(newsPosts).where(eq(newsPosts.id, postId)).returning({ id: newsPosts.id, title: newsPosts.title });
    if (!p) throw new NotFoundException('Post not found');
    await this.audit.record(this.db, actor, 'news.delete', 'news_posts', postId, { title: p.title });
  }

  events(f: ListCalendarEvents) {
    return this.db
      .select()
      .from(calendarEvents)
      .where(
        and(
          f.from ? gte(sql`coalesce(${calendarEvents.endDate}, ${calendarEvents.date})`, f.from) : undefined,
          f.to ? lte(calendarEvents.date, f.to) : undefined,
          f.kind ? eq(calendarEvents.kind, f.kind) : undefined,
        ),
      )
      .orderBy(asc(calendarEvents.date));
  }

  async createEvent(body: CreateCalendarEvent, actor: CurrentUser) {
    const [e] = await this.db.insert(calendarEvents).values(body).returning();
    await this.audit.record(this.db, actor, 'calendar.create', 'calendar_events', e.id, body);
    return e;
  }

  async updateEvent(eventId: string, body: UpdateCalendarEvent, actor: CurrentUser) {
    const [e] = await this.db.update(calendarEvents).set(body).where(eq(calendarEvents.id, eventId)).returning();
    if (!e) throw new NotFoundException('Event not found');
    await this.audit.record(this.db, actor, 'calendar.update', 'calendar_events', eventId, body);
    return e;
  }

  async removeEvent(eventId: string, actor: CurrentUser) {
    const [e] = await this.db.delete(calendarEvents).where(eq(calendarEvents.id, eventId)).returning({ id: calendarEvents.id });
    if (!e) throw new NotFoundException('Event not found');
    await this.audit.record(this.db, actor, 'calendar.delete', 'calendar_events', eventId);
  }
}
