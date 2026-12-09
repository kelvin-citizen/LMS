import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, desc, eq, ilike, ne, or, sql, type SQL } from 'drizzle-orm';
import { AuditService } from '../../../common/audit.service';
import { hashPassword } from '../../../common/auth/crypto';
import { PERMISSIONS } from '../../../common/auth/current-user';
import { like } from '../../../common/format';
import { ensureTermFees } from '../../../common/term-fees';
import { DatabaseService } from '../../../database/database.service';
import { academicYears, feeSchedules, guardians, rolePermissions, schoolSettings, sessions, staff, students, terms, users } from '../../../db';
import type { CurrentUser } from '../../../types/auth';
import type { CreateAcademicYear, ListAccounts, SetAccountStatus, SetRolePermissions, SetStudentAccount, TermDates, UpdateSettings } from '../../../types/settings';
import { AuthService } from '../../auth/auth.service';
import { editableRole } from './settings.dto';

/** Admin › Settings: school details, academic years and terms, roles, and sign-in accounts. */
@Injectable()
export class SettingsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly audit: AuditService,
    private readonly auth: AuthService,
  ) {}

  async get() {
    const [s] = await this.database.db.select().from(schoolSettings).limit(1);
    return s;
  }

  async update(body: UpdateSettings, actor: CurrentUser) {
    const [s] = await this.database.db.update(schoolSettings).set(body).where(eq(schoolSettings.id, 1)).returning();
    await this.audit.record(this.database.db, actor, 'settings.update', 'school_settings', null, body);
    return s;
  }

  async years() {
    const db = this.database.db;
    const [ys, ts] = await Promise.all([db.select().from(academicYears).orderBy(desc(academicYears.startsOn)), db.select().from(terms)]);
    const order = { first: 1, second: 2, third: 3 };
    return ys.map((y) => ({ ...y, terms: ts.filter((t) => t.academicYearId === y.id).sort((a, b) => order[a.name] - order[b.name]) }));
  }

  /** New academic year with its three terms. It does not become current until a term is made current. */
  async createYear(body: CreateAcademicYear, actor: CurrentUser) {
    return this.database.db.transaction(async (tx) => {
      const [y] = await tx.insert(academicYears).values({ name: body.name, startsOn: body.startsOn, endsOn: body.endsOn }).returning();
      const created = await tx
        .insert(terms)
        .values((['first', 'second', 'third'] as const).map((name) => ({ academicYearId: y.id, name, startsOn: body.terms?.[name]?.startsOn ?? null, endsOn: body.terms?.[name]?.endsOn ?? null })))
        .returning();
      await this.audit.record(tx, actor, 'academic_year.create', 'academic_years', y.id, body);
      return { ...y, terms: created };
    });
  }

  async updateTerm(termId: string, body: TermDates, actor: CurrentUser) {
    if (body.startsOn && body.endsOn && body.endsOn < body.startsOn) throw new BadRequestException('The term ends before it starts.');
    const [t] = await this.database.db.update(terms).set(body).where(eq(terms.id, termId)).returning();
    if (!t) throw new NotFoundException('Term not found');
    await this.audit.record(this.database.db, actor, 'term.update', 'terms', termId, body);
    return t;
  }

  /**
   * Start a term: it becomes the current term (and its year the current year). If it has no fee
   * schedule yet, the previous current term's amounts are copied, and every learner is billed.
   */
  async makeCurrent(termId: string, actor: CurrentUser) {
    return this.database.db.transaction(async (tx) => {
      const [t] = await tx.select().from(terms).where(eq(terms.id, termId));
      if (!t) throw new NotFoundException('Term not found');
      if (!t.startsOn || !t.endsOn) throw new BadRequestException('Set the term dates first.');
      const [previous] = await tx.select({ id: terms.id }).from(terms).where(eq(terms.isCurrent, true));
      await tx.update(terms).set({ isCurrent: false }).where(and(eq(terms.isCurrent, true), ne(terms.id, termId)));
      await tx.update(terms).set({ isCurrent: true }).where(eq(terms.id, termId));
      await tx.update(academicYears).set({ isCurrent: false }).where(and(eq(academicYears.isCurrent, true), ne(academicYears.id, t.academicYearId)));
      await tx.update(academicYears).set({ isCurrent: true }).where(eq(academicYears.id, t.academicYearId));
      const [{ n }] = await tx.select({ n: sql<number>`count(*)::int` }).from(feeSchedules).where(eq(feeSchedules.termId, termId));
      if (n === 0 && previous && previous.id !== termId) {
        await tx.execute(sql`insert into fee_schedules (term_id, level, amount_pesewas) select ${termId}::uuid, level, amount_pesewas from fee_schedules where term_id = ${previous.id}::uuid`);
      }
      const billed = await ensureTermFees(tx, termId);
      await this.audit.record(tx, actor, 'term.make_current', 'terms', termId, { billed });
      return { ...t, isCurrent: true, billed };
    });
  }

  /** What each role can open in the admin portal. Administrators can open everything. */
  async roles() {
    const rows = await this.database.db.select().from(rolePermissions);
    return {
      permissions: PERMISSIONS,
      roles: editableRole.options.map((role) => ({ role, permissions: rows.filter((r) => r.role === role).map((r) => r.permission) })),
    };
  }

  async setRole(roleParam: string, body: SetRolePermissions, actor: CurrentUser) {
    if (actor.role !== 'admin') throw new ForbiddenException('Only an administrator can change what roles can do.');
    const role = editableRole.safeParse(roleParam);
    if (!role.success) throw new BadRequestException('That role cannot be changed.');
    await this.database.db.transaction(async (tx) => {
      await tx.delete(rolePermissions).where(eq(rolePermissions.role, role.data));
      const unique = [...new Set(body.permissions)];
      if (unique.length) await tx.insert(rolePermissions).values(unique.map((permission) => ({ role: role.data, permission })));
      await this.audit.record(tx, actor, 'role.permissions', 'role_permissions', null, { role: role.data, permissions: unique });
    });
    return this.roles();
  }

  /** Every sign-in account, with the person it belongs to. */
  accounts(f: ListAccounts) {
    const name = sql<string>`coalesce(concat_ws(' ', ${staff.title}, ${staff.fullName}), ${students.firstName} || ' ' || ${students.lastName}, concat_ws(' ', ${guardians.title}, ${guardians.fullName}))`;
    const where: (SQL | undefined)[] = [f.role ? eq(users.role, f.role) : undefined, f.status ? eq(users.status, f.status) : undefined];
    if (f.q) where.push(or(ilike(name, like(f.q)), ilike(users.email, like(f.q)), ilike(users.phone, like(f.q)), ilike(users.loginCode, like(f.q))));
    return this.database.db
      .select({
        id: users.id,
        role: users.role,
        status: users.status,
        email: users.email,
        phone: users.phone,
        loginCode: users.loginCode,
        lastSignInAt: users.lastSignInAt,
        createdAt: users.createdAt,
        name,
        staffId: staff.id,
        studentId: students.id,
        guardianId: guardians.id,
      })
      .from(users)
      .leftJoin(staff, eq(staff.userId, users.id))
      .leftJoin(students, eq(students.userId, users.id))
      .leftJoin(guardians, eq(guardians.userId, users.id))
      .where(and(...where))
      .orderBy(asc(users.role), asc(name));
  }

  /** Re-send the set-up link (invited) or a reset link (active). */
  async sendLink(userId: string, actor: CurrentUser) {
    const db = this.database.db;
    const [u] = await db.select().from(users).where(eq(users.id, userId));
    if (!u) throw new NotFoundException('Account not found');
    if (!u.email) throw new BadRequestException('This account has no email address. Set a password for it instead.');
    await this.auth.issueLink(db, u.id, u.email, u.status === 'invited' ? 'invite' : 'reset');
    await this.audit.record(db, actor, 'account.send_link', 'users', userId);
    return { message: `A link has been sent to ${u.email}.` };
  }

  /** Pause or restore a parent or learner account. Staff use Staff › Pause access. */
  async setStatus(userId: string, body: SetAccountStatus, actor: CurrentUser) {
    if (userId === actor.userId) throw new BadRequestException('You cannot change your own account here.');
    return this.database.db.transaction(async (tx) => {
      const [u] = await tx.select().from(users).where(eq(users.id, userId));
      if (!u) throw new NotFoundException('Account not found');
      if (!['parent', 'student'].includes(u.role)) throw new BadRequestException('Use Staff › Pause access for staff accounts.');
      const status = body.status === 'active' && !u.passwordHash ? 'invited' : body.status;
      const [updated] = await tx.update(users).set({ status }).where(eq(users.id, userId)).returning({ id: users.id, status: users.status });
      if (status === 'paused') await tx.delete(sessions).where(eq(sessions.userId, userId));
      await this.audit.record(tx, actor, 'account.status', 'users', userId, body);
      return updated;
    });
  }

  /**
   * Learner portal account: signs in with the admission number and a password the school gives
   * them. Calling again resets the password.
   */
  async studentAccount(studentId: string, body: SetStudentAccount, actor: CurrentUser) {
    return this.database.db.transaction(async (tx) => {
      const [s] = await tx.select().from(students).where(eq(students.id, studentId));
      if (!s) throw new NotFoundException('Student not found');
      if (s.status !== 'active') throw new BadRequestException('Only current learners can have an account.');
      const passwordHash = await hashPassword(body.password);
      let userId = s.userId;
      if (userId) {
        await tx.update(users).set({ passwordHash, status: 'active' }).where(eq(users.id, userId));
        await tx.delete(sessions).where(eq(sessions.userId, userId));
      } else {
        [{ id: userId }] = await tx.insert(users).values({ role: 'student', loginCode: s.admissionNo, passwordHash, status: 'active' }).returning({ id: users.id });
        await tx.update(students).set({ userId }).where(eq(students.id, studentId));
      }
      await this.audit.record(tx, actor, 'account.student', 'users', userId, { studentId });
      return { userId, loginCode: s.admissionNo };
    });
  }

  /** Parent portal account: signs in with their phone number; gets a set-up link by email if they have one. */
  async guardianAccount(guardianId: string, actor: CurrentUser) {
    return this.database.db.transaction(async (tx) => {
      const [g] = await tx.select().from(guardians).where(eq(guardians.id, guardianId));
      if (!g) throw new NotFoundException('Guardian not found');
      if (g.userId) throw new BadRequestException('This guardian already has an account.');
      const [u] = await tx.insert(users).values({ role: 'parent', phone: g.phone, email: g.email, status: 'invited' }).returning({ id: users.id });
      await tx.update(guardians).set({ userId: u.id }).where(eq(guardians.id, guardianId));
      const link = await this.auth.issueLink(tx, u.id, g.email, 'invite');
      await this.audit.record(tx, actor, 'account.guardian', 'users', u.id, { guardianId });
      return g.email
        ? { userId: u.id, message: `A set-up link has been sent to ${g.email}.` }
        : { userId: u.id, setupLink: link, message: `No email on file. Text this link to ${g.phone}; it works once, for 7 days.` };
    });
  }
}
