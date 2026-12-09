import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { and, count, desc, eq, ilike, or, sql, type SQL } from 'drizzle-orm';
import { AuditService } from '../../../common/audit.service';
import { like } from '../../../common/format';
import { OutboxService } from '../../../common/outbox.service';
import { SchoolService } from '../../../common/school.service';
import { DatabaseService } from '../../../database/database.service';
import { classes, messageRecipients, messages, staff } from '../../../db';
import type { CurrentUser } from '../../../types/auth';
import type { Database, Transaction } from '../../../types/database';
import type { AudienceFilter, ListMessages, PreviewMessage, Recipient, SendMessage } from '../../../types/messages';

/** GSM-7 characters fit 160 per SMS (153 when split); anything else (e.g. emoji) drops to 70 / 67. */
const GSM = /^[\n\r @£$¥èéùìòÇØøÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ!"#¤%&'()*+,\-./0-9:;<=>?¡A-ZÄÖÑÜ§¿a-zäöñüà^{}\\[~\]|€]*$/;
export function smsParts(body: string): { parts: number; perPart: number; unicode: boolean } {
  const unicode = !GSM.test(body);
  const extended = unicode ? 0 : (body.match(/[\^{}\\[~\]|€]/g)?.length ?? 0); // count double
  const len = body.length + extended;
  const [single, multi] = unicode ? [70, 67] : [160, 153];
  return { parts: len === 0 ? 0 : len <= single ? 1 : Math.ceil(len / multi), perPart: len <= single ? single : multi, unicode };
}

/** Admin › Messages: texts and emails to parents and staff, and who they reach. */
@Injectable()
export class MessagesService {
  private readonly logger = new Logger('Messages');

  constructor(
    private readonly database: DatabaseService,
    private readonly school: SchoolService,
    private readonly outbox: OutboxService,
    private readonly audit: AuditService,
  ) {}

  async list(f: ListMessages) {
    const where: (SQL | undefined)[] = [f.channel ? eq(messages.channel, f.channel) : undefined];
    if (f.q) where.push(or(ilike(messages.body, like(f.q)), ilike(messages.subject, like(f.q)), ilike(messages.audienceLabel, like(f.q))));
    const condition = and(...where);
    const [items, [{ total }]] = await Promise.all([
      this.database.db
        .select({
          id: messages.id,
          channel: messages.channel,
          audienceLabel: messages.audienceLabel,
          subject: messages.subject,
          body: messages.body,
          sentAt: messages.sentAt,
          sentBy: sql<string | null>`nullif(concat_ws(' ', ${staff.title}, ${staff.fullName}), '')`,
          recipients: sql<number>`(select count(*)::int from message_recipients r where r.message_id = ${messages.id})`,
          delivered: sql<number>`(select count(*)::int from message_recipients r where r.message_id = ${messages.id} and r.status in ('sent', 'delivered'))`,
          failed: sql<number>`(select count(*)::int from message_recipients r where r.message_id = ${messages.id} and r.status = 'failed')`,
        })
        .from(messages)
        .leftJoin(staff, eq(staff.id, messages.sentBy))
        .where(condition)
        .orderBy(desc(messages.sentAt))
        .limit(f.pageSize)
        .offset((f.page - 1) * f.pageSize),
      this.database.db.select({ total: count() }).from(messages).where(condition),
    ]);
    return { items, total, page: f.page, pageSize: f.pageSize };
  }

  async get(messageId: string) {
    const [m] = await this.database.db.select().from(messages).where(eq(messages.id, messageId));
    if (!m) throw new NotFoundException('Message not found');
    const recipients = await this.database.db
      .select({ address: messageRecipients.address, status: messageRecipients.status, error: messageRecipients.error, updatedAt: messageRecipients.updatedAt })
      .from(messageRecipients)
      .where(eq(messageRecipients.messageId, messageId));
    return { ...m, recipients };
  }

  /** Before sending: how many people it reaches, how many have no number/email, and SMS parts. */
  async preview(body: PreviewMessage) {
    const { recipients, missing } = await this.resolve(this.database.db, body.channel, body.audience as AudienceFilter);
    const sms = body.channel === 'sms' ? smsParts(body.body) : null;
    return {
      audienceLabel: await this.label(body.audience as AudienceFilter),
      recipients: recipients.length,
      missingAddress: missing,
      sample: recipients.slice(0, 5).map((r) => r.name),
      sms: sms && { ...sms, totalMessages: sms.parts * recipients.length },
    };
  }

  /** Save the message and its recipients, then deliver in the background. */
  async send(body: SendMessage, actor: CurrentUser) {
    const filter = body.audience as AudienceFilter;
    const label = await this.label(filter);
    const term = await this.school.currentTerm();
    const message = await this.database.db.transaction(async (tx) => {
      const { recipients } = await this.resolve(tx, body.channel, filter, term.id);
      if (!recipients.length) throw new BadRequestException('Nobody in that group has a ' + (body.channel === 'sms' ? 'phone number.' : 'email address.'));
      const [m] = await tx
        .insert(messages)
        .values({ channel: body.channel, audienceLabel: label, audienceFilter: filter, subject: body.subject ?? null, body: body.body, sentBy: actor.staffId })
        .returning();
      await tx.insert(messageRecipients).values(recipients.map((r) => ({ messageId: m.id, guardianId: r.guardianId, staffId: r.staffId, studentId: r.studentId, address: r.address })));
      await this.audit.record(tx, actor, 'message.send', 'messages', m.id, { channel: body.channel, audience: label, recipients: recipients.length });
      return { ...m, recipients: recipients.length };
    });
    void this.deliver(message.id, body.channel, body.subject ?? null, body.body);
    return message;
  }

  /** Who a message reaches. Guardians are each counted once even with several children. */
  async resolve(db: Database | Transaction, channel: 'sms' | 'email', audience: AudienceFilter, termId?: string): Promise<{ recipients: Recipient[]; missing: number }> {
    const addr = channel === 'sms' ? sql.raw('phone') : sql.raw('email');
    let rows: { guardian_id: string | null; staff_id: string | null; student_id: string | null; name: string; address: string | null }[];
    if (audience.group === 'staff') {
      rows = (
        await db.execute<(typeof rows)[number]>(sql`
          select null as guardian_id, id as staff_id, null as student_id, concat_ws(' ', title, full_name) as name, ${addr} as address
          from staff where active order by full_name
        `)
      ).rows;
    } else {
      let filter = sql`true`;
      if (audience.group === 'classes') filter = audience.classIds.length ? sql`s.class_id in (${sql.join(audience.classIds.map((c) => sql`${c}::uuid`), sql`, `)})` : sql`false`;
      if (audience.group === 'learners') filter = audience.studentIds.length ? sql`s.id in (${sql.join(audience.studentIds.map((c) => sql`${c}::uuid`), sql`, `)})` : sql`false`;
      if (audience.group === 'owing') {
        const tid = termId ?? (await this.school.currentTerm()).id;
        filter = sql`exists (select 1 from student_fee_balances b where b.student_id = s.id and b.term_id = ${tid}::uuid and b.fee_status <> 'paid')
          ${audience.classId ? sql`and s.class_id = ${audience.classId}::uuid` : sql``}`;
      }
      rows = (
        await db.execute<(typeof rows)[number]>(sql`
          select distinct on (g.id) g.id as guardian_id, null as staff_id, s.id as student_id,
            concat_ws(' ', g.title, g.full_name) as name, g.${addr} as address
          from students s
          join student_guardians sg on sg.student_id = s.id and sg.is_primary
          join guardians g on g.id = sg.guardian_id
          where s.status = 'active' and ${filter}
          order by g.id, s.last_name
        `)
      ).rows;
    }
    const recipients = rows
      .filter((r) => r.address && r.address.trim())
      .map((r) => ({ guardianId: r.guardian_id, staffId: r.staff_id, studentId: r.student_id, name: r.name, address: r.address!.trim() }));
    return { recipients, missing: rows.length - recipients.length };
  }

  async label(audience: AudienceFilter): Promise<string> {
    switch (audience.group) {
      case 'all':
        return 'All parents';
      case 'staff':
        return 'All staff';
      case 'learners':
        return `Parents of ${audience.studentIds.length} chosen learner${audience.studentIds.length === 1 ? '' : 's'}`;
      case 'owing': {
        if (!audience.classId) return 'Parents with fees owing';
        const [c] = await this.database.db.select({ name: classes.name }).from(classes).where(eq(classes.id, audience.classId));
        return `Parents with fees owing · ${c?.name ?? 'class'}`;
      }
      case 'classes': {
        const names = audience.classIds.length
          ? (await this.database.db.execute<{ name: string }>(sql`select name from classes where id in (${sql.join(audience.classIds.map((c) => sql`${c}::uuid`), sql`, `)}) order by sort_order`)).rows.map((r) => r.name)
          : [];
        return `Parents · ${names.join(', ')}`;
      }
    }
  }

  /**
   * Hands each queued recipient to the outbox and records the result. Runs after the request
   * returns. With a real provider, move this to a job queue (docs/backend-plan.md §8).
   */
  async deliver(messageId: string, channel: 'sms' | 'email', subject: string | null, body: string) {
    const db = this.database.db;
    const queued = await db.select().from(messageRecipients).where(and(eq(messageRecipients.messageId, messageId), eq(messageRecipients.status, 'queued')));
    for (const r of queued) {
      try {
        const result = await this.outbox.deliver({ channel, to: r.address, subject, body });
        await db
          .update(messageRecipients)
          .set(result.ok ? { status: 'sent', providerRef: result.providerRef } : { status: 'failed', error: result.error })
          .where(eq(messageRecipients.id, r.id));
      } catch (err) {
        this.logger.error(`Delivery to ${r.address} failed: ${String(err)}`);
        await db.update(messageRecipients).set({ status: 'failed', error: String(err).slice(0, 300) }).where(eq(messageRecipients.id, r.id));
      }
    }
  }
}
