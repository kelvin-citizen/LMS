import { HttpException, HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, desc, eq, gte, lte, or, sql } from 'drizzle-orm';
import { NotifierService } from '../../common/notifier.service';
import { DatabaseService } from '../../database/database.service';
import { calendarEvents, enquiries, newsPosts, schoolSettings, staff } from '../../db';
import type { CreateEnquiry, PublicEventsQuery, PublicNewsQuery } from '../../types/public';

const TYPE_LABEL = { admission: 'New admission enquiry', school_visit: 'School visit request', digital_skills: 'Digital Skills enquiry' } as const;

/** What the public website reads and posts without signing in. */
@Injectable()
export class PublicService {
  // At most 5 enquiries per address per hour.
  private readonly recent = new Map<string, number[]>();

  constructor(
    private readonly database: DatabaseService,
    private readonly notifier: NotifierService,
  ) {}

  private get db() {
    return this.database.db;
  }

  /** Live on the website: published, or scheduled and its time has come. */
  private published() {
    return or(eq(newsPosts.status, 'published'), and(eq(newsPosts.status, 'scheduled'), lte(newsPosts.publishAt, sql`now()`)));
  }

  async school() {
    const [s] = await this.db
      .select({ schoolName: schoolSettings.schoolName, motto: schoolSettings.motto, officePhone: schoolSettings.officePhone, officeEmail: schoolSettings.officeEmail, address: schoolSettings.address })
      .from(schoolSettings)
      .limit(1);
    return s;
  }

  /** Published posts, plus scheduled posts whose time has come. */
  news(q: PublicNewsQuery) {
    return this.db
      .select({ title: newsPosts.title, slug: newsPosts.slug, category: newsPosts.category, excerpt: newsPosts.excerpt, coverPath: newsPosts.coverPath, publishAt: newsPosts.publishAt, featured: newsPosts.featured })
      .from(newsPosts)
      .where(and(this.published(), q.category ? eq(newsPosts.category, q.category) : undefined))
      .orderBy(desc(newsPosts.featured), desc(newsPosts.publishAt))
      .limit(q.limit);
  }

  async post(slug: string) {
    const [p] = await this.db
      .select({
        title: newsPosts.title,
        slug: newsPosts.slug,
        category: newsPosts.category,
        excerpt: newsPosts.excerpt,
        body: newsPosts.body,
        coverPath: newsPosts.coverPath,
        publishAt: newsPosts.publishAt,
        author: sql<string | null>`nullif(concat_ws(' ', ${staff.title}, ${staff.fullName}), '')`,
      })
      .from(newsPosts)
      .leftJoin(staff, eq(staff.id, newsPosts.authorId))
      .where(and(eq(newsPosts.slug, slug), this.published()));
    if (!p) throw new NotFoundException('Post not found');
    return p;
  }

  events(q: PublicEventsQuery) {
    return this.db
      .select({ date: calendarEvents.date, endDate: calendarEvents.endDate, title: calendarEvents.title, description: calendarEvents.description, kind: calendarEvents.kind })
      .from(calendarEvents)
      .where(and(eq(calendarEvents.isPublic, true), q.from ? gte(sql`coalesce(${calendarEvents.endDate}, ${calendarEvents.date})`, q.from) : undefined))
      .orderBy(asc(calendarEvents.date));
  }

  /** Website enquiry forms: admission, school visit, Digital Skills. */
  /** `ip` is the sender's address, for the rate limit. */
  async enquire(body: CreateEnquiry, ip: string | undefined) {
    const thanks = { message: 'Thank you. The school office will be in touch soon.' };
    if (body.website) return thanks; // bot: pretend it worked
    const key = ip ?? 'unknown';
    const hourAgo = Date.now() - 3_600_000;
    const times = (this.recent.get(key) ?? []).filter((t) => t > hourAgo);
    if (times.length >= 5) throw new HttpException('Too many enquiries from this connection. Please call the school office.', HttpStatus.TOO_MANY_REQUESTS);
    this.recent.set(key, [...times, Date.now()]);

    const { website: _w, ...fields } = body;
    await this.db.transaction(async (tx) => {
      const [e] = await tx.insert(enquiries).values({ ...fields, email: fields.email ?? null }).returning({ id: enquiries.id });
      const [settings] = await tx.select({ notify: schoolSettings.notifyNewEnquiry }).from(schoolSettings).limit(1);
      if (settings?.notify !== false) {
        await this.notifier.notifyAdmins(tx, { title: TYPE_LABEL[body.type], detail: `${body.name} · ${body.detail}`, href: `/admin/admissions?enquiry=${e.id}` });
      }
    });
    return thanks;
  }
}
