import { BadRequestException, Injectable } from '@nestjs/common';
import { and, asc, eq, sql } from 'drizzle-orm';
import { AuditService } from '../../../common/audit.service';
import { SchoolService } from '../../../common/school.service';
import { DatabaseService } from '../../../database/database.service';
import { attendanceRecords, classes, students, studentTermAttendance } from '../../../db';
import type { AttendanceOverviewQuery, RegisterQuery, SaveRegister } from '../../../types/attendance';
import type { CurrentUser } from '../../../types/auth';

/** Daily class registers. */
@Injectable()
export class AttendanceService {
  constructor(
    private readonly database: DatabaseService,
    private readonly school: SchoolService,
    private readonly audit: AuditService,
  ) {}

  /** Every class for a day: register taken or not, and present / absent / late counts. */
  async overview(q: AttendanceOverviewQuery) {
    const rows = await this.database.db.execute<{
      class_id: string; name: string; size: number; marked: number; present: number; absent: number; late: number; excused: number;
    }>(sql`
      select c.id as class_id, c.name,
        (select count(*)::int from students s where s.class_id = c.id and s.status = 'active') as size,
        count(a.*)::int as marked,
        count(*) filter (where a.mark = 'present')::int as present,
        count(*) filter (where a.mark = 'absent')::int as absent,
        count(*) filter (where a.mark = 'late')::int as late,
        count(*) filter (where a.mark = 'excused')::int as excused
      from classes c
      left join attendance_records a on a.class_id = c.id and a.date = ${q.date}::date
      where c.archived_at is null
      group by c.id
      order by c.sort_order
    `);
    return rows.rows.map((r) => ({
      classId: r.class_id, name: r.name, size: r.size, taken: r.marked > 0,
      present: r.present, absent: r.absent, late: r.late, excused: r.excused,
    }));
  }

  /** The register for one class and day: every active learner with their mark (null = not marked). */
  async register(q: RegisterQuery) {
    const term = await this.school.currentTerm();
    const db = this.database.db;
    const rows = await db
      .select({
        studentId: students.id,
        admissionNo: students.admissionNo,
        firstName: students.firstName,
        lastName: students.lastName,
        gender: students.gender,
        mark: attendanceRecords.mark,
        note: attendanceRecords.note,
        termPercent: studentTermAttendance.percent,
      })
      .from(students)
      .leftJoin(attendanceRecords, and(eq(attendanceRecords.studentId, students.id), eq(attendanceRecords.date, q.date)))
      .leftJoin(studentTermAttendance, and(eq(studentTermAttendance.studentId, students.id), eq(studentTermAttendance.termId, term.id)))
      .where(and(eq(students.classId, q.classId), eq(students.status, 'active')))
      .orderBy(asc(students.lastName), asc(students.firstName));
    return { classId: q.classId, date: q.date, taken: rows.some((r) => r.mark !== null), students: rows };
  }

  /** Save a whole register at once. Re-saving the same day updates the marks. */
  async save(body: SaveRegister, actor: CurrentUser) {
    const term = await this.school.currentTerm();
    if (term.startsOn && body.date < term.startsOn) throw new BadRequestException('That date is before the term started.');
    if (body.date > new Date().toISOString().slice(0, 10)) throw new BadRequestException('You cannot mark a register for a future date.');
    const day = new Date(`${body.date}T12:00:00Z`).getUTCDay();
    if (day === 0 || day === 6) throw new BadRequestException('That date is a weekend.');

    await this.database.db.transaction(async (tx) => {
      const [cls] = await tx.select({ id: classes.id }).from(classes).where(eq(classes.id, body.classId));
      if (!cls) throw new BadRequestException('That class does not exist');
      const inClass = new Set(
        (await tx.select({ id: students.id }).from(students).where(and(eq(students.classId, body.classId), eq(students.status, 'active')))).map((s) => s.id),
      );
      const stray = body.marks.find((m) => !inClass.has(m.studentId));
      if (stray) throw new BadRequestException('A learner in the register is not in this class.');
      await tx
        .insert(attendanceRecords)
        .values(body.marks.map((m) => ({ studentId: m.studentId, date: body.date, classId: body.classId, termId: term.id, mark: m.mark, note: m.note ?? null, recordedBy: actor.staffId })))
        .onConflictDoUpdate({
          target: [attendanceRecords.studentId, attendanceRecords.date],
          set: { mark: sql`excluded.mark`, note: sql`excluded.note`, classId: sql`excluded.class_id`, recordedBy: sql`excluded.recorded_by`, recordedAt: sql`now()` },
        });
      await this.audit.record(tx, actor, 'attendance.save', 'classes', body.classId, { date: body.date, marks: body.marks.length });
    });
    return this.register({ classId: body.classId, date: body.date });
  }
}
