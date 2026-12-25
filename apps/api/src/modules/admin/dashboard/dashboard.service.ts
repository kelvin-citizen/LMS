import { Injectable } from '@nestjs/common';
import { and, asc, desc, eq, gte, ilike, isNull, or, sql } from 'drizzle-orm';
import { fullName, like } from '../../../common/format';
import { SchoolService } from '../../../common/school.service';
import { DatabaseService } from '../../../database/database.service';
import { calendarEvents, classes, enquiries, payments, staff, students } from '../../../db';
import type { SearchQuery } from '../../../types/dashboard';

/** The admin home page and the top-bar search. */
@Injectable()
export class DashboardService {
  constructor(
    private readonly database: DatabaseService,
    private readonly school: SchoolService,
  ) {}

  /** Everything on the admin home page in one call. */
  async dashboard() {
    const db = this.database.db;
    const term = await this.school.currentTerm();
    const today = new Date().toISOString().slice(0, 10);
    const [counts, todayAttendance, fees, recentPayments, newEnquiries, upcoming, pendingPlans] = await Promise.all([
      db.execute<{ students: number; girls: number; boys: number; staff: number; classes: number }>(sql`
        select (select count(*)::int from students where status = 'active') as students,
          (select count(*)::int from students where status = 'active' and gender = 'female') as girls,
          (select count(*)::int from students where status = 'active' and gender = 'male') as boys,
          (select count(*)::int from staff where active) as staff,
          (select count(*)::int from classes where archived_at is null) as classes
      `),
      db.execute<{ marked: number; present: number; registers: number; latest: string | null }>(sql`
        with d as (select coalesce(max(date), ${today}::date) as day from attendance_records where date <= ${today}::date)
        select count(*)::int as marked, count(*) filter (where mark in ('present', 'late'))::int as present,
          count(distinct class_id)::int as registers, (select day::text from d) as latest
        from attendance_records where date = (select day from d)
      `),
      db.execute<{ due: number; paid: number; owing: number }>(sql`
        select coalesce(sum(b.due_pesewas), 0)::int as due, coalesce(sum(b.paid_pesewas), 0)::int as paid,
          count(*) filter (where b.fee_status <> 'paid')::int as owing
        from student_fee_balances b join students s on s.id = b.student_id
        where b.term_id = ${term.id}::uuid and s.status = 'active'
      `),
      db
        .select({ id: payments.id, receiptNo: payments.receiptNo, studentId: students.id, studentName: fullName(students.firstName, students.lastName), className: classes.name, amountPesewas: payments.amountPesewas, method: payments.method, paidOn: payments.paidOn })
        .from(payments)
        .innerJoin(students, eq(students.id, payments.studentId))
        .leftJoin(classes, eq(classes.id, students.classId))
        .where(isNull(payments.voidedAt))
        .orderBy(desc(payments.createdAt))
        .limit(5),
      db.select().from(enquiries).where(eq(enquiries.status, 'new')).orderBy(desc(enquiries.receivedAt)).limit(5),
      db
        .select()
        .from(calendarEvents)
        .where(gte(sql`coalesce(${calendarEvents.endDate}, ${calendarEvents.date})`, today))
        .orderBy(asc(calendarEvents.date))
        .limit(5),
      db.execute<{ n: number }>(sql`select count(*)::int as n from lesson_plans where status = 'submitted' and term_id = ${term.id}::uuid`),
    ]);
    const c = counts.rows[0];
    const a = todayAttendance.rows[0];
    const f = fees.rows[0];
    return {
      term,
      students: { total: c.students, girls: c.girls, boys: c.boys },
      staff: c.staff,
      classes: c.classes,
      attendance: { date: a.latest, registersTaken: a.registers, marked: a.marked, present: a.present, percent: a.marked ? Math.round((a.present / a.marked) * 100) : null },
      fees: { duePesewas: f.due, paidPesewas: f.paid, outstandingPesewas: Math.max(f.due - f.paid, 0), collectionRate: f.due ? Math.round((f.paid / f.due) * 100) : 0, learnersOwing: f.owing },
      recentPayments,
      newEnquiries,
      upcomingEvents: upcoming,
      lessonPlansWaiting: pendingPlans.rows[0].n,
    };
  }

  /** Top-bar search across learners, staff, classes, receipts and enquiries (max 20 each). */
  async search({ q }: SearchQuery) {
    const db = this.database.db;
    const pattern = like(q);
    const [learners, people, classList, receipts, enquiryList] = await Promise.all([
      db
        .select({ id: students.id, admissionNo: students.admissionNo, name: fullName(students.firstName, students.lastName), className: classes.name, status: students.status })
        .from(students)
        .leftJoin(classes, eq(classes.id, students.classId))
        .where(or(ilike(fullName(students.firstName, students.lastName), pattern), ilike(students.admissionNo, pattern)))
        .orderBy(asc(students.lastName))
        .limit(20),
      db
        .select({ id: staff.id, staffNo: staff.staffNo, name: sql<string>`concat_ws(' ', ${staff.title}, ${staff.fullName})`, role: staff.role })
        .from(staff)
        .where(or(ilike(staff.fullName, pattern), ilike(staff.email, pattern), ilike(staff.staffNo, pattern)))
        .limit(20),
      db.select({ id: classes.id, name: classes.name }).from(classes).where(and(isNull(classes.archivedAt), or(ilike(classes.name, pattern), ilike(classes.code, pattern)))).limit(20),
      db
        .select({ id: payments.id, receiptNo: payments.receiptNo, studentName: fullName(students.firstName, students.lastName), amountPesewas: payments.amountPesewas })
        .from(payments)
        .innerJoin(students, eq(students.id, payments.studentId))
        .where(or(ilike(payments.receiptNo, pattern), ilike(payments.transactionRef, pattern)))
        .limit(20),
      db.select({ id: enquiries.id, name: enquiries.name, type: enquiries.type, status: enquiries.status }).from(enquiries).where(or(ilike(enquiries.name, pattern), ilike(enquiries.phone, pattern), ilike(enquiries.email, pattern))).limit(20),
    ]);
    return { q, students: learners, staff: people, classes: classList, payments: receipts, enquiries: enquiryList };
  }
}
