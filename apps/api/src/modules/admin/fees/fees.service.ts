import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, count, desc, eq, ilike, isNull, or, sql, type SQL } from 'drizzle-orm';
import { AuditService } from '../../../common/audit.service';
import { fullName, like } from '../../../common/format';
import { SchoolService } from '../../../common/school.service';
import { ensureTermFees } from '../../../common/term-fees';
import { DatabaseService } from '../../../database/database.service';
import { classes, feeSchedules, payments, schoolSettings, staff, studentFeeBalances, students, studentTermFees, terms, academicYears } from '../../../db';
import type { CurrentUser } from '../../../types/auth';
import type { FeesTermQuery, ListBalances, ListPayments, RecordPayment, SetFeeSchedule, SetStudentFee, VoidPayment } from '../../../types/fees';

const today = () => new Date().toISOString().slice(0, 10);

/** Fees, balances, payments and receipts. */
@Injectable()
export class FeesService {
  constructor(
    private readonly database: DatabaseService,
    private readonly school: SchoolService,
    private readonly audit: AuditService,
  ) {}

  private async termId(given?: string) {
    return given ?? (await this.school.currentTerm()).id;
  }

  /** Fees page header: billed, collected, outstanding, counts by status, by class and by method. */
  async summary(q: FeesTermQuery) {
    const termId = await this.termId(q.termId);
    const db = this.database.db;
    const [totals, byClass, byMethod, recent] = await Promise.all([
      db.execute<{ due: number; paid: number; balance: number; learners: number; paid_n: number; part_n: number; owing_n: number }>(sql`
        select coalesce(sum(due_pesewas), 0)::int as due, coalesce(sum(paid_pesewas), 0)::int as paid,
          coalesce(sum(greatest(balance_pesewas, 0)), 0)::int as balance, count(*)::int as learners,
          count(*) filter (where fee_status = 'paid')::int as paid_n,
          count(*) filter (where fee_status = 'part_paid')::int as part_n,
          count(*) filter (where fee_status = 'owing')::int as owing_n
        from student_fee_balances b join students s on s.id = b.student_id
        where b.term_id = ${termId}::uuid and s.status = 'active'
      `),
      db.execute<{ class_id: string; name: string; due: number; paid: number; balance: number; owing: number }>(sql`
        select c.id as class_id, c.name, coalesce(sum(b.due_pesewas), 0)::int as due, coalesce(sum(b.paid_pesewas), 0)::int as paid,
          coalesce(sum(greatest(b.balance_pesewas, 0)), 0)::int as balance, count(*) filter (where b.fee_status <> 'paid')::int as owing
        from classes c
        left join students s on s.class_id = c.id and s.status = 'active'
        left join student_fee_balances b on b.student_id = s.id and b.term_id = ${termId}::uuid
        where c.archived_at is null
        group by c.id order by c.sort_order
      `),
      db
        .select({ method: payments.method, total: sql<number>`sum(${payments.amountPesewas})::int`, n: count() })
        .from(payments)
        .where(and(eq(payments.termId, termId), isNull(payments.voidedAt)))
        .groupBy(payments.method),
      this.paymentRows(and(eq(payments.termId, termId), isNull(payments.voidedAt))).orderBy(desc(payments.createdAt)).limit(5),
    ]);
    const t = totals.rows[0];
    return {
      termId,
      duePesewas: t.due,
      paidPesewas: t.paid,
      outstandingPesewas: t.balance,
      collectionRate: t.due ? Math.round((t.paid / t.due) * 100) : 0,
      learners: { total: t.learners, paid: t.paid_n, partPaid: t.part_n, owing: t.owing_n },
      byClass: byClass.rows.map((r) => ({ classId: r.class_id, name: r.name, duePesewas: r.due, paidPesewas: r.paid, outstandingPesewas: r.balance, owing: r.owing })),
      byMethod,
      recentPayments: recent,
    };
  }

  /** Per-learner balances for the term (Fees › Balances, and the "who owes" list). */
  async balances(f: ListBalances) {
    const termId = await this.termId(f.termId);
    const where: (SQL | undefined)[] = [
      eq(students.status, 'active'),
      f.classId ? eq(students.classId, f.classId) : undefined,
      f.feeStatus ? eq(studentFeeBalances.feeStatus, f.feeStatus) : undefined,
    ];
    if (f.q) where.push(or(ilike(fullName(students.firstName, students.lastName), like(f.q)), ilike(students.admissionNo, like(f.q))));
    return this.database.db
      .select({
        studentId: students.id,
        admissionNo: students.admissionNo,
        firstName: students.firstName,
        lastName: students.lastName,
        classId: classes.id,
        className: classes.name,
        duePesewas: studentFeeBalances.duePesewas,
        paidPesewas: studentFeeBalances.paidPesewas,
        balancePesewas: studentFeeBalances.balancePesewas,
        feeStatus: studentFeeBalances.feeStatus,
        discountNote: studentTermFees.discountNote,
      })
      .from(students)
      .innerJoin(studentFeeBalances, and(eq(studentFeeBalances.studentId, students.id), eq(studentFeeBalances.termId, termId)))
      .leftJoin(studentTermFees, and(eq(studentTermFees.studentId, students.id), eq(studentTermFees.termId, termId)))
      .leftJoin(classes, eq(classes.id, students.classId))
      .where(and(...where))
      .orderBy(asc(classes.sortOrder), asc(students.lastName), asc(students.firstName));
  }

  /** Change what one learner is billed this term (a discount or scholarship), with a note. */
  async setStudentFee(studentId: string, body: SetStudentFee, actor: CurrentUser) {
    const termId = await this.termId(body.termId);
    const [row] = await this.database.db
      .insert(studentTermFees)
      .values({ studentId, termId, amountPesewas: body.amountPesewas, discountNote: body.discountNote ?? null })
      .onConflictDoUpdate({ target: [studentTermFees.studentId, studentTermFees.termId], set: { amountPesewas: body.amountPesewas, discountNote: body.discountNote ?? null } })
      .returning();
    await this.audit.record(this.database.db, actor, 'fees.student_amount', 'students', studentId, body);
    return row;
  }

  async schedule(q: FeesTermQuery) {
    const termId = await this.termId(q.termId);
    return { termId, amounts: await this.database.db.select().from(feeSchedules).where(eq(feeSchedules.termId, termId)) };
  }

  /**
   * Set the term's fees per level. Learners billed the old standard amount move to the new one;
   * learners with a discount note keep their amount. Anyone not yet billed is billed now.
   */
  async setSchedule(body: SetFeeSchedule, actor: CurrentUser) {
    const termId = await this.termId(body.termId);
    await this.database.db.transaction(async (tx) => {
      for (const a of body.amounts) {
        await tx.execute(sql`
          update student_term_fees f set amount_pesewas = ${a.amountPesewas}
          from students s join classes c on c.id = s.class_id
          where f.student_id = s.id and f.term_id = ${termId}::uuid and c.level = ${a.level}
            and f.discount_note is null
        `);
        await tx
          .insert(feeSchedules)
          .values({ termId, level: a.level, amountPesewas: a.amountPesewas })
          .onConflictDoUpdate({ target: [feeSchedules.termId, feeSchedules.level], set: { amountPesewas: a.amountPesewas } });
      }
      await ensureTermFees(tx, termId);
      await this.audit.record(tx, actor, 'fees.schedule', 'terms', termId, body);
    });
    return this.schedule({ termId });
  }

  private paymentRows(where: SQL | undefined) {
    return this.database.db
      .select({
        id: payments.id,
        receiptNo: payments.receiptNo,
        studentId: students.id,
        admissionNo: students.admissionNo,
        studentName: fullName(students.firstName, students.lastName),
        className: classes.name,
        amountPesewas: payments.amountPesewas,
        method: payments.method,
        transactionRef: payments.transactionRef,
        paidOn: payments.paidOn,
        recordedBy: sql<string | null>`nullif(concat_ws(' ', ${staff.title}, ${staff.fullName}), '')`,
        voidedAt: payments.voidedAt,
        voidReason: payments.voidReason,
        createdAt: payments.createdAt,
      })
      .from(payments)
      .innerJoin(students, eq(students.id, payments.studentId))
      .leftJoin(classes, eq(classes.id, students.classId))
      .leftJoin(staff, eq(staff.id, payments.recordedBy))
      .where(where);
  }

  async payments(f: ListPayments) {
    const termId = await this.termId(f.termId);
    const where: (SQL | undefined)[] = [
      eq(payments.termId, termId),
      f.includeVoided ? undefined : isNull(payments.voidedAt),
      f.classId ? eq(students.classId, f.classId) : undefined,
      f.studentId ? eq(payments.studentId, f.studentId) : undefined,
      f.method ? eq(payments.method, f.method) : undefined,
    ];
    if (f.q) {
      where.push(or(ilike(fullName(students.firstName, students.lastName), like(f.q)), ilike(students.admissionNo, like(f.q)), ilike(payments.receiptNo, like(f.q)), ilike(payments.transactionRef, like(f.q))));
    }
    const condition = and(...where);
    const [items, [{ total }]] = await Promise.all([
      this.paymentRows(condition)
        .orderBy(desc(payments.paidOn), desc(payments.createdAt))
        .limit(f.pageSize)
        .offset((f.page - 1) * f.pageSize),
      this.database.db.select({ total: count() }).from(payments).innerJoin(students, eq(students.id, payments.studentId)).where(condition),
    ]);
    return { items, total, page: f.page, pageSize: f.pageSize };
  }

  /** Record a payment. Receipt numbers come from a sequence: RCT-<yy>-<n>. */
  async record(body: RecordPayment, actor: CurrentUser) {
    const termId = await this.termId(body.termId);
    const paidOn = body.paidOn ?? today();
    if (paidOn > today()) throw new BadRequestException('The payment date cannot be in the future.');
    const paymentId = await this.database.db.transaction(async (tx) => {
      const [student] = await tx.select({ id: students.id }).from(students).where(eq(students.id, body.studentId));
      if (!student) throw new BadRequestException('That learner does not exist');
      await ensureTermFees(tx, termId, [body.studentId]);
      const next = await tx.execute<{ n: string }>(sql`select nextval('receipt_number_seq') as n`);
      const receiptNo = `RCT-${paidOn.slice(2, 4)}-${next.rows[0].n}`;
      const [p] = await tx
        .insert(payments)
        .values({ receiptNo, studentId: body.studentId, termId, amountPesewas: body.amountPesewas, method: body.method, transactionRef: body.transactionRef ?? null, paidOn, recordedBy: actor.staffId })
        .returning({ id: payments.id });
      await this.audit.record(tx, actor, 'payment.create', 'payments', p.id, { ...body, receiptNo });
      return p.id;
    });
    return this.receipt(paymentId);
  }

  /** Receipt: the payment, learner, school details and the balance after it. */
  async receipt(paymentId: string) {
    const db = this.database.db;
    const [p] = await this.paymentRows(eq(payments.id, paymentId));
    if (!p) throw new NotFoundException('Payment not found');
    const [[pay], [settings]] = await Promise.all([
      db
        .select({ termId: payments.termId, termName: terms.name, year: academicYears.name })
        .from(payments)
        .innerJoin(terms, eq(terms.id, payments.termId))
        .innerJoin(academicYears, eq(academicYears.id, terms.academicYearId))
        .where(eq(payments.id, paymentId)),
      db.select().from(schoolSettings).limit(1),
    ]);
    const [balance] = await db
      .select()
      .from(studentFeeBalances)
      .where(and(eq(studentFeeBalances.studentId, p.studentId), eq(studentFeeBalances.termId, pay.termId)));
    return { ...p, term: { id: pay.termId, name: pay.termName, academicYear: pay.year }, school: settings, balance: balance ?? null };
  }

  /** Void a payment (never deleted). Administrators only, with a reason. */
  async void(paymentId: string, body: VoidPayment, actor: CurrentUser) {
    if (actor.role !== 'admin') throw new ForbiddenException('Only an administrator can void a payment.');
    await this.database.db.transaction(async (tx) => {
      const [p] = await tx
        .update(payments)
        .set({ voidedAt: new Date(), voidReason: body.reason })
        .where(and(eq(payments.id, paymentId), isNull(payments.voidedAt)))
        .returning({ id: payments.id });
      if (!p) throw new BadRequestException('Payment not found or already voided.');
      await this.audit.record(tx, actor, 'payment.void', 'payments', paymentId, body);
    });
    return this.receipt(paymentId);
  }
}
