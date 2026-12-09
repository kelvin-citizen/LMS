import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, count, desc, eq, ilike, or, sql, type SQL } from 'drizzle-orm';
import { AuditService } from '../../../common/audit.service';
import { fullName, like } from '../../../common/format';
import { SchoolService } from '../../../common/school.service';
import { ensureTermFees } from '../../../common/term-fees';
import { DatabaseService } from '../../../database/database.service';
import { classes, guardians, payments, resultPositions, staff, studentClassHistory, studentFeeBalances, studentGuardians, students, studentTermAttendance, subjects } from '../../../db';
import type { CurrentUser } from '../../../types/auth';
import type { Paged } from '../../../types/common';
import type { Transaction } from '../../../types/database';
import type { CreateStudent, ListStudents, StudentRow, UpdateStudent } from '../../../types/students';

const today = () => new Date().toISOString().slice(0, 10);

@Injectable()
export class StudentsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly school: SchoolService,
    private readonly audit: AuditService,
  ) {}

  private get db() {
    return this.database.db;
  }

  /** GET /admin/students: the list for the current term. */
  async listCurrentTerm(f: ListStudents): Promise<Paged<StudentRow>> {
    const term = await this.school.currentTerm();
    return this.list(f, term.id);
  }

  /** GET /admin/students/export.csv: the same list as a CSV, for the current term. */
  async exportCsvCurrentTerm(f: ListStudents): Promise<string> {
    const term = await this.school.currentTerm();
    return this.exportCsv(f, term.id);
  }

  /** Students list, filters and paging (Students page; also the learner picker and CSV export). */
  async list(f: ListStudents, termId: string, opts: { all?: boolean } = {}): Promise<Paged<StudentRow>> {
    const where: (SQL | undefined)[] = [
      f.status === 'all' ? undefined : eq(students.status, f.status),
      f.classId ? eq(students.classId, f.classId) : undefined,
      f.feeStatus ? eq(studentFeeBalances.feeStatus, f.feeStatus) : undefined,
    ];
    const q = f.q?.trim();
    if (q) {
      where.push(
        or(
          ilike(fullName(students.firstName, students.lastName), like(q)),
          ilike(students.admissionNo, like(q)),
          ilike(guardians.fullName, like(q)),
          ilike(guardians.phone, like(q)),
        ),
      );
    }
    const condition = and(...where);

    const base = () =>
      this.db
        .select({
          id: students.id,
          admissionNo: students.admissionNo,
          firstName: students.firstName,
          lastName: students.lastName,
          gender: students.gender,
          dateOfBirth: students.dateOfBirth,
          status: students.status,
          classId: classes.id,
          className: classes.name,
          guardianName: guardians.fullName,
          guardianPhone: guardians.phone,
          feeStatus: studentFeeBalances.feeStatus,
          balancePesewas: studentFeeBalances.balancePesewas,
          attendancePercent: studentTermAttendance.percent,
        })
        .from(students)
        .leftJoin(classes, eq(classes.id, students.classId))
        .leftJoin(studentGuardians, and(eq(studentGuardians.studentId, students.id), eq(studentGuardians.isPrimary, true)))
        .leftJoin(guardians, eq(guardians.id, studentGuardians.guardianId))
        .leftJoin(studentFeeBalances, and(eq(studentFeeBalances.studentId, students.id), eq(studentFeeBalances.termId, termId)))
        .leftJoin(studentTermAttendance, and(eq(studentTermAttendance.studentId, students.id), eq(studentTermAttendance.termId, termId)))
        .where(condition);

    const order = [asc(classes.sortOrder), asc(students.lastName), asc(students.firstName)];
    if (opts.all) {
      const items = await base().orderBy(...order);
      return { items, total: items.length, page: 1, pageSize: items.length };
    }
    const [items, [{ total }]] = await Promise.all([
      base()
        .orderBy(...order)
        .limit(f.pageSize)
        .offset((f.page - 1) * f.pageSize),
      this.db
        .select({ total: count() })
        .from(students)
        .leftJoin(studentGuardians, and(eq(studentGuardians.studentId, students.id), eq(studentGuardians.isPrimary, true)))
        .leftJoin(guardians, eq(guardians.id, studentGuardians.guardianId))
        .leftJoin(studentFeeBalances, and(eq(studentFeeBalances.studentId, students.id), eq(studentFeeBalances.termId, termId)))
        .where(condition),
    ]);
    return { items, total, page: f.page, pageSize: f.pageSize };
  }

  /** Everything on the student page. */
  async get(id: string) {
    const term = await this.school.currentTerm();
    const [student] = await this.db
      .select({
        student: students,
        className: classes.name,
        classLevel: classes.level,
        classTeacherId: staff.id,
        classTeacherName: staff.fullName,
        classTeacherTitle: staff.title,
      })
      .from(students)
      .leftJoin(classes, eq(classes.id, students.classId))
      .leftJoin(staff, eq(staff.id, classes.classTeacherId))
      .where(eq(students.id, id))
      .limit(1);
    if (!student) throw new NotFoundException('Student not found');

    const [guardianRows, [fees], [attendance], results, paymentRows] = await Promise.all([
      this.db
        .select({ guardian: guardians, relationship: studentGuardians.relationship, isPrimary: studentGuardians.isPrimary })
        .from(studentGuardians)
        .innerJoin(guardians, eq(guardians.id, studentGuardians.guardianId))
        .where(eq(studentGuardians.studentId, id))
        .orderBy(desc(studentGuardians.isPrimary)),
      this.db
        .select()
        .from(studentFeeBalances)
        .where(and(eq(studentFeeBalances.studentId, id), eq(studentFeeBalances.termId, term.id))),
      this.db
        .select()
        .from(studentTermAttendance)
        .where(and(eq(studentTermAttendance.studentId, id), eq(studentTermAttendance.termId, term.id))),
      this.db
        .select({
          subjectId: subjects.id,
          subject: subjects.name,
          classScore: resultPositions.classScore,
          examScore: resultPositions.examScore,
          total: resultPositions.total,
          grade: resultPositions.grade,
          remark: resultPositions.remark,
          position: resultPositions.position,
        })
        .from(subjects)
        .leftJoin(
          resultPositions,
          and(eq(resultPositions.subjectId, subjects.id), eq(resultPositions.studentId, id), eq(resultPositions.termId, term.id)),
        )
        .orderBy(asc(subjects.sortOrder)),
      this.db
        .select()
        .from(payments)
        .where(eq(payments.studentId, id))
        .orderBy(desc(payments.paidOn)),
    ]);

    const scored = results.filter((r) => r.total !== null);
    const average = scored.length ? Math.round(scored.reduce((a, r) => a + (r.total ?? 0), 0) / scored.length) : null;
    return {
      ...student.student,
      class: student.student.classId ? { id: student.student.classId, name: student.className, level: student.classLevel } : null,
      classTeacher: student.classTeacherId
        ? { id: student.classTeacherId, name: [student.classTeacherTitle, student.classTeacherName].filter(Boolean).join(' ') }
        : null,
      guardians: guardianRows.map((g) => ({ ...g.guardian, relationship: g.relationship, isPrimary: g.isPrimary })),
      term: { id: term.id, label: term.label, academicYear: term.academicYear },
      fees: fees ?? null,
      attendance: attendance ?? null,
      results,
      average,
      payments: paymentRows,
    };
  }

  /** Admit a learner: student, guardian link, class history and this term's fee row, in one go. */
  async create(body: CreateStudent, actor: CurrentUser) {
    const term = await this.school.currentTerm();
    return this.db.transaction(async (tx) => {
      const [cls] = await tx.select({ id: classes.id }).from(classes).where(eq(classes.id, body.classId));
      if (!cls) throw new BadRequestException('That class does not exist');

      const admissionNo = await this.nextAdmissionNo(tx);
      const [student] = await tx
        .insert(students)
        .values({
          admissionNo,
          firstName: body.firstName,
          lastName: body.lastName,
          gender: body.gender,
          dateOfBirth: body.dateOfBirth,
          classId: body.classId,
          admittedOn: body.admittedOn ?? today(),
          medicalNotes: body.medicalNotes ?? null,
        })
        .returning();

      let guardianId = body.guardianId;
      if (guardianId) {
        const [g] = await tx.select({ id: guardians.id }).from(guardians).where(eq(guardians.id, guardianId));
        if (!g) throw new BadRequestException('That guardian does not exist');
      } else if (body.guardian) {
        const { relationship: _relationship, ...g } = body.guardian;
        [{ id: guardianId }] = await tx
          .insert(guardians)
          .values({ ...g, email: g.email ?? null })
          .returning({ id: guardians.id });
      }
      await tx.insert(studentGuardians).values({
        studentId: student.id,
        guardianId: guardianId!,
        relationship: body.guardian?.relationship ?? 'Parent',
        isPrimary: true,
      });
      await tx.insert(studentClassHistory).values({ studentId: student.id, academicYearId: term.academicYearId, classId: body.classId });
      await ensureTermFees(tx, term.id, [student.id]);
      await this.audit.record(tx, actor, 'student.create', 'students', student.id, body);
      return student;
    });
  }

  async update(id: string, body: UpdateStudent, actor: CurrentUser) {
    const term = await this.school.currentTerm();
    return this.db.transaction(async (tx) => {
      const [current] = await tx.select().from(students).where(eq(students.id, id)).for('update');
      if (!current) throw new NotFoundException('Student not found');

      const { guardian, ...fields } = body;
      const changes: Partial<typeof students.$inferInsert> = { ...fields };

      if (fields.classId && fields.classId !== current.classId) {
        const [cls] = await tx.select({ id: classes.id }).from(classes).where(eq(classes.id, fields.classId));
        if (!cls) throw new BadRequestException('That class does not exist');
        await tx
          .insert(studentClassHistory)
          .values({ studentId: id, academicYearId: term.academicYearId, classId: fields.classId })
          .onConflictDoNothing();
      }
      if (fields.status && fields.status !== 'active' && current.status === 'active') {
        changes.leftOn = fields.leftOn ?? today();
      }
      if (fields.status === 'active') {
        changes.leftOn = null;
        changes.statusNote = fields.statusNote ?? null;
      }

      const [updated] = Object.keys(changes).length
        ? await tx.update(students).set(changes).where(eq(students.id, id)).returning()
        : [current];

      if (guardian && Object.keys(guardian).length) {
        const [link] = await tx
          .select({ guardianId: studentGuardians.guardianId })
          .from(studentGuardians)
          .where(and(eq(studentGuardians.studentId, id), eq(studentGuardians.isPrimary, true)));
        if (!link) throw new BadRequestException('This learner has no primary guardian to update');
        const { relationship, ...g } = guardian;
        if (Object.keys(g).length) await tx.update(guardians).set(g).where(eq(guardians.id, link.guardianId));
        if (relationship) {
          await tx
            .update(studentGuardians)
            .set({ relationship })
            .where(and(eq(studentGuardians.studentId, id), eq(studentGuardians.guardianId, link.guardianId)));
        }
      }
      // A learner coming back mid-term needs this term's fees.
      if (updated.status === 'active') await ensureTermFees(tx, term.id, [id]);
      await this.audit.record(tx, actor, 'student.update', 'students', id, body);
      return updated;
    });
  }

  /** "CT" + next number. Locked so two admissions at once cannot take the same number. */
  private async nextAdmissionNo(tx: Transaction): Promise<string> {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('students.admission_no'))`);
    const result = await tx.execute<{ next: number }>(sql`
      select coalesce(max(substring(admission_no from 3)::int), 999) + 1 as next
      from students where admission_no ~ '^CT[0-9]+$'
    `);
    return `CT${result.rows[0].next}`;
  }

  /** CSV of the filtered list (Students › Export). */
  async exportCsv(f: ListStudents, termId: string): Promise<string> {
    const { items } = await this.list(f, termId, { all: true });
    const head = ['Admission no', 'First name', 'Last name', 'Gender', 'Date of birth', 'Class', 'Guardian', 'Guardian phone', 'Status', 'Fees', 'Balance (GHS)', 'Attendance %'];
    const rows = items.map((s) => [
      s.admissionNo,
      s.firstName,
      s.lastName,
      s.gender,
      s.dateOfBirth,
      s.className ?? '',
      s.guardianName ?? '',
      s.guardianPhone ?? '',
      s.status,
      s.feeStatus ?? '',
      s.balancePesewas === null ? '' : (s.balancePesewas / 100).toFixed(2),
      s.attendancePercent === null ? '' : String(s.attendancePercent),
    ]);
    // Quote every cell; a leading = + - @ is neutralised so spreadsheets do not run it as a formula.
    const cell = (v: string) => `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
    return [head, ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
  }
}
