import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, desc, eq, ilike, or, sql, type SQL } from 'drizzle-orm';
import { AuditService } from '../../../common/audit.service';
import { like } from '../../../common/format';
import { SchoolService } from '../../../common/school.service';
import { DatabaseService } from '../../../database/database.service';
import { classes, classSubjects, lessonPlans, sessions, staff, subjects, timetableSlots, users } from '../../../db';
import type { CurrentUser } from '../../../types/auth';
import type { CreateStaff, ListStaff, PauseStaff, UpdateStaff } from '../../../types/staff';
import { AuthService } from '../../auth/auth.service';

/** Admin › Staff: the staff list, profiles, adding staff and managing their access. */
@Injectable()
export class StaffService {
  constructor(
    private readonly database: DatabaseService,
    private readonly school: SchoolService,
    private readonly audit: AuditService,
    private readonly auth: AuthService,
  ) {}

  /** Staff list with the class each person leads and how many subject classes they teach. */
  async list(f: ListStaff) {
    const where: (SQL | undefined)[] = [
      f.role ? eq(staff.role, f.role) : undefined,
      f.status === 'all' ? undefined : eq(staff.active, f.status === 'active'),
    ];
    if (f.q) where.push(or(ilike(staff.fullName, like(f.q)), ilike(staff.email, like(f.q)), ilike(staff.staffNo, like(f.q)), ilike(staff.phone, like(f.q))));
    return this.database.db
      .select({
        id: staff.id,
        staffNo: staff.staffNo,
        title: staff.title,
        fullName: staff.fullName,
        role: staff.role,
        email: staff.email,
        phone: staff.phone,
        specialisms: staff.specialisms,
        joinedOn: staff.joinedOn,
        active: staff.active,
        accountStatus: users.status,
        lastSignInAt: users.lastSignInAt,
        classTeacherOf: sql<string[]>`coalesce((select array_agg(c.name order by c.sort_order) from classes c where c.class_teacher_id = ${staff.id} and c.archived_at is null), '{}')`,
        subjectClasses: sql<number>`(select count(*)::int from class_subjects cs where cs.teacher_id = ${staff.id})`,
      })
      .from(staff)
      .leftJoin(users, eq(users.id, staff.userId))
      .where(and(...where))
      .orderBy(asc(staff.staffNo));
  }

  async get(id: string) {
    const db = this.database.db;
    const [row] = await db
      .select({ staff, accountStatus: users.status, lastSignInAt: users.lastSignInAt })
      .from(staff)
      .leftJoin(users, eq(users.id, staff.userId))
      .where(eq(staff.id, id));
    if (!row) throw new NotFoundException('Staff member not found');
    const term = await this.school.currentTerm().catch(() => null);
    const [led, teaching, periods, plans] = await Promise.all([
      db.select({ id: classes.id, name: classes.name }).from(classes).where(eq(classes.classTeacherId, id)),
      db
        .select({ classId: classes.id, className: classes.name, subjectId: subjects.id, subject: subjects.name })
        .from(classSubjects)
        .innerJoin(classes, eq(classes.id, classSubjects.classId))
        .innerJoin(subjects, eq(subjects.id, classSubjects.subjectId))
        .where(eq(classSubjects.teacherId, id))
        .orderBy(asc(classes.sortOrder), asc(subjects.sortOrder)),
      term
        ? db
            .select({ n: sql<number>`count(*)::int` })
            .from(timetableSlots)
            .where(and(eq(timetableSlots.teacherId, id), eq(timetableSlots.termId, term.id)))
        : Promise.resolve([{ n: 0 }]),
      db
        .select({ id: lessonPlans.id, week: lessonPlans.week, topic: lessonPlans.topic, status: lessonPlans.status, className: classes.name, subject: subjects.name })
        .from(lessonPlans)
        .innerJoin(classes, eq(classes.id, lessonPlans.classId))
        .innerJoin(subjects, eq(subjects.id, lessonPlans.subjectId))
        .where(eq(lessonPlans.teacherId, id))
        .orderBy(desc(lessonPlans.week))
        .limit(10),
    ]);
    return { ...row.staff, accountStatus: row.accountStatus, lastSignInAt: row.lastSignInAt, classTeacherOf: led, teaching, periodsPerWeek: periods[0].n, lessonPlans: plans };
  }

  /** Adds the staff member and their sign-in account, and sends a set-up link. */
  async create(body: CreateStaff, actor: CurrentUser) {
    return this.database.db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext('staff.staff_no'))`);
      const next = await tx.execute<{ n: number }>(sql`select coalesce(max(substring(staff_no from 2)::int), 0) + 1 as n from staff where staff_no ~ '^t[0-9]+$'`);
      const staffNo = `t${String(next.rows[0].n).padStart(2, '0')}`;
      const [user] = await tx.insert(users).values({ role: body.role, email: body.email, status: 'invited' }).returning({ id: users.id });
      const [member] = await tx
        .insert(staff)
        .values({ ...body, userId: user.id, staffNo, joinedOn: body.joinedOn ?? new Date().toISOString().slice(0, 10) })
        .returning();
      await this.auth.issueLink(tx, user.id, body.email, 'invite');
      await this.audit.record(tx, actor, 'staff.create', 'staff', member.id, body);
      return member;
    });
  }

  async update(id: string, body: UpdateStaff, actor: CurrentUser) {
    return this.database.db.transaction(async (tx) => {
      const [current] = await tx.select().from(staff).where(eq(staff.id, id));
      if (!current) throw new NotFoundException('Staff member not found');
      if (body.role && body.role !== 'admin' && current.userId === actor.userId && current.role === 'admin') {
        throw new BadRequestException('You cannot remove your own administrator role.');
      }
      const [updated] = Object.keys(body).length ? await tx.update(staff).set(body).where(eq(staff.id, id)).returning() : [current];
      if (current.userId && (body.role || body.email)) {
        await tx
          .update(users)
          .set({ ...(body.role && { role: body.role }), ...(body.email && { email: body.email }) })
          .where(eq(users.id, current.userId));
        // A role change takes effect at the next sign-in.
        if (body.role && body.role !== current.role) await tx.delete(sessions).where(eq(sessions.userId, current.userId));
      }
      await this.audit.record(tx, actor, 'staff.update', 'staff', id, body);
      return updated;
    });
  }

  /** Pause access: signs them out everywhere and blocks sign-in. Their records stay. */
  async pause(id: string, body: PauseStaff, actor: CurrentUser) {
    return this.database.db.transaction(async (tx) => {
      const [member] = await tx.update(staff).set({ active: false, pausedReason: body.reason ?? null }).where(eq(staff.id, id)).returning();
      if (!member) throw new NotFoundException('Staff member not found');
      if (member.userId === actor.userId) throw new BadRequestException('You cannot pause your own access.');
      if (member.userId) {
        await tx.update(users).set({ status: 'paused' }).where(eq(users.id, member.userId));
        await tx.delete(sessions).where(eq(sessions.userId, member.userId));
      }
      await this.audit.record(tx, actor, 'staff.pause', 'staff', id, body);
      return member;
    });
  }

  async restore(id: string, actor: CurrentUser) {
    return this.database.db.transaction(async (tx) => {
      const [member] = await tx.update(staff).set({ active: true, pausedReason: null }).where(eq(staff.id, id)).returning();
      if (!member) throw new NotFoundException('Staff member not found');
      if (member.userId) {
        // Someone who never set a password goes back to "invited", not "active".
        await tx
          .update(users)
          .set({ status: sql`case when ${users.passwordHash} is null then 'invited'::account_status else 'active'::account_status end` })
          .where(eq(users.id, member.userId));
      }
      await this.audit.record(tx, actor, 'staff.restore', 'staff', id);
      return member;
    });
  }

  /** Emails a password reset link (or a fresh invite if they never finished setting up). */
  async resetPassword(id: string, actor: CurrentUser) {
    const db = this.database.db;
    const [row] = await db.select({ userId: staff.userId, email: staff.email, status: users.status }).from(staff).leftJoin(users, eq(users.id, staff.userId)).where(eq(staff.id, id));
    if (!row?.userId) throw new NotFoundException('This staff member has no sign-in account');
    await this.auth.issueLink(db, row.userId, row.email, row.status === 'invited' ? 'invite' : 'reset');
    await this.audit.record(db, actor, 'staff.reset_password', 'staff', id);
    return { message: `A link has been sent to ${row.email}.` };
  }
}
