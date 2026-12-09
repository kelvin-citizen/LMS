import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, desc, eq, ilike, or, sql, type SQL } from 'drizzle-orm';
import { AuditService } from '../../../common/audit.service';
import { like } from '../../../common/format';
import { DatabaseService } from '../../../database/database.service';
import { enquiries, enquiryNotes, staff } from '../../../db';
import type { AddEnquiryNote, ListEnquiries, UpdateEnquiry } from '../../../types/admissions';
import type { CurrentUser } from '../../../types/auth';
import type { CreateStudent } from '../../../types/students';
import { StudentsService } from '../students/students.service';

/** Enquiries from the website (admissions, school visits, Digital Skills). */
@Injectable()
export class AdmissionsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly audit: AuditService,
    private readonly students: StudentsService,
  ) {}

  private get db() {
    return this.database.db;
  }

  async list(f: ListEnquiries) {
    const where: (SQL | undefined)[] = [
      f.type ? eq(enquiries.type, f.type) : undefined,
      f.status === 'all' ? undefined : f.status === 'open' ? sql`${enquiries.status} <> 'closed'` : eq(enquiries.status, f.status),
    ];
    if (f.q) where.push(or(ilike(enquiries.name, like(f.q)), ilike(enquiries.email, like(f.q)), ilike(enquiries.phone, like(f.q)), ilike(enquiries.detail, like(f.q))));
    const db = this.db;
    const [items, counts] = await Promise.all([
      db
        .select({
          enquiry: enquiries,
          assignedName: sql<string | null>`nullif(concat_ws(' ', ${staff.title}, ${staff.fullName}), '')`,
          notes: sql<number>`(select count(*)::int from enquiry_notes n where n.enquiry_id = ${enquiries.id})`,
        })
        .from(enquiries)
        .leftJoin(staff, eq(staff.id, enquiries.assignedTo))
        .where(and(...where))
        .orderBy(desc(enquiries.receivedAt)),
      db.select({ status: enquiries.status, n: sql<number>`count(*)::int` }).from(enquiries).groupBy(enquiries.status),
    ]);
    return { counts: Object.fromEntries(counts.map((c) => [c.status, c.n])), items: items.map((r) => ({ ...r.enquiry, assignedName: r.assignedName, notes: r.notes })) };
  }

  async get(enquiryId: string) {
    const db = this.db;
    const [e] = await db.select().from(enquiries).where(eq(enquiries.id, enquiryId));
    if (!e) throw new NotFoundException('Enquiry not found');
    const notes = await db
      .select({ id: enquiryNotes.id, body: enquiryNotes.body, createdAt: enquiryNotes.createdAt, author: sql<string | null>`nullif(concat_ws(' ', ${staff.title}, ${staff.fullName}), '')` })
      .from(enquiryNotes)
      .leftJoin(staff, eq(staff.id, enquiryNotes.authorId))
      .where(eq(enquiryNotes.enquiryId, enquiryId))
      .orderBy(asc(enquiryNotes.createdAt));
    return { ...e, notes };
  }

  async update(enquiryId: string, body: UpdateEnquiry, actor: CurrentUser) {
    const [e] = await this.db.update(enquiries).set(body).where(eq(enquiries.id, enquiryId)).returning();
    if (!e) throw new NotFoundException('Enquiry not found');
    await this.audit.record(this.db, actor, 'enquiry.update', 'enquiries', enquiryId, body);
    return e;
  }

  async addNote(enquiryId: string, body: AddEnquiryNote, actor: CurrentUser) {
    const [note] = await this.db.insert(enquiryNotes).values({ enquiryId, authorId: actor.staffId, body: body.body }).returning();
    // A first note on a new enquiry means someone has been in touch.
    await this.db.update(enquiries).set({ status: 'contacted' }).where(and(eq(enquiries.id, enquiryId), eq(enquiries.status, 'new')));
    return note;
  }

  /** Admit the child from an admission enquiry: creates the learner and closes the enquiry. */
  async enrol(enquiryId: string, body: CreateStudent, actor: CurrentUser) {
    const [e] = await this.db.select().from(enquiries).where(eq(enquiries.id, enquiryId));
    if (!e) throw new NotFoundException('Enquiry not found');
    if (e.type !== 'admission') throw new BadRequestException('Only admission enquiries can be enrolled.');
    if (e.studentId) throw new BadRequestException('This enquiry has already been enrolled.');
    const student = await this.students.create(body, actor);
    await this.db.update(enquiries).set({ studentId: student.id, status: 'closed' }).where(eq(enquiries.id, enquiryId));
    await this.audit.record(this.db, actor, 'enquiry.enrol', 'enquiries', enquiryId, { studentId: student.id });
    return student;
  }
}
