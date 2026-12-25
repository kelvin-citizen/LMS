import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, eq, inArray, sql } from 'drizzle-orm';
import { AuditService } from '../../../common/audit.service';
import { NotifierService } from '../../../common/notifier.service';
import { SchoolService } from '../../../common/school.service';
import { DatabaseService } from '../../../database/database.service';
import { academicYears, classes, gradeBands, reportCards, resultPositions, results, schoolSettings, students, studentTermAttendance, subjects, terms } from '../../../db';
import type { CurrentUser } from '../../../types/auth';
import type { ReleaseReportCards, ReportCardQuery, ResultsSheetQuery, SaveReportCardRemarks, SaveResults } from '../../../types/results';

/** Results entry (class score /30 + exam /70), positions, and report cards. */
@Injectable()
export class ResultsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly school: SchoolService,
    private readonly audit: AuditService,
    private readonly notifier: NotifierService,
  ) {}

  private async termId(given?: string) {
    return given ?? (await this.school.currentTerm()).id;
  }

  /** Score sheet for one class and subject. Grade and position appear once both scores are in. */
  async sheet(q: ResultsSheetQuery) {
    const termId = await this.termId(q.termId);
    const rows = await this.database.db
      .select({
        studentId: students.id,
        admissionNo: students.admissionNo,
        firstName: students.firstName,
        lastName: students.lastName,
        classScore: results.classScore,
        examScore: results.examScore,
        total: results.total,
        grade: resultPositions.grade,
        remark: resultPositions.remark,
        position: resultPositions.position,
      })
      .from(students)
      .leftJoin(results, and(eq(results.studentId, students.id), eq(results.subjectId, q.subjectId), eq(results.termId, termId)))
      .leftJoin(resultPositions, and(eq(resultPositions.studentId, students.id), eq(resultPositions.subjectId, q.subjectId), eq(resultPositions.termId, termId)))
      .where(and(eq(students.classId, q.classId), eq(students.status, 'active')))
      .orderBy(asc(students.lastName), asc(students.firstName));
    const done = rows.filter((r) => r.classScore !== null && r.examScore !== null);
    return {
      termId,
      rows,
      entered: done.length,
      classAverage: done.length ? Math.round(done.reduce((a, r) => a + (r.total ?? 0), 0) / done.length) : null,
      gradeBands: await this.database.db.select().from(gradeBands).orderBy(asc(gradeBands.grade)),
    };
  }

  /** Save the sheet. Blank scores are allowed (still being marked). */
  async save(body: SaveResults, actor: CurrentUser) {
    const termId = await this.termId(body.termId);
    await this.database.db.transaction(async (tx) => {
      const ids = body.rows.map((r) => r.studentId);
      const ok = await tx.select({ id: students.id }).from(students).where(and(inArray(students.id, ids), eq(students.classId, body.classId)));
      if (ok.length !== new Set(ids).size) throw new BadRequestException('A learner in the sheet is not in this class.');
      const [released] = await tx
        .select({ n: sql<number>`count(*)::int` })
        .from(reportCards)
        .where(and(eq(reportCards.classId, body.classId), eq(reportCards.termId, termId), sql`${reportCards.releasedAt} is not null`));
      if (released.n > 0) throw new BadRequestException('Report cards for this class have been released. Results can no longer be changed.');
      await tx
        .insert(results)
        .values(body.rows.map((r) => ({ ...r, subjectId: body.subjectId, termId, classId: body.classId, enteredBy: actor.staffId })))
        .onConflictDoUpdate({
          target: [results.studentId, results.subjectId, results.termId],
          set: { classScore: sql`excluded.class_score`, examScore: sql`excluded.exam_score`, classId: sql`excluded.class_id`, enteredBy: sql`excluded.entered_by` },
        });
      await this.audit.record(tx, actor, 'results.save', 'classes', body.classId, { subjectId: body.subjectId, termId, rows: body.rows.length });
    });
    return this.sheet({ classId: body.classId, subjectId: body.subjectId, termId });
  }

  /** Everything printed on one learner's report card. */
  async reportCard(studentId: string, q: ReportCardQuery) {
    const termId = await this.termId(q.termId);
    const db = this.database.db;
    const [student] = await db
      .select({ s: students, className: classes.name, classId: classes.id })
      .from(students)
      .leftJoin(classes, eq(classes.id, students.classId))
      .where(eq(students.id, studentId));
    if (!student) throw new NotFoundException('Student not found');
    const [[term], [settings], subjectRows, [attendance], [card], [size]] = await Promise.all([
      db.select({ id: terms.id, name: terms.name, startsOn: terms.startsOn, endsOn: terms.endsOn, year: academicYears.name }).from(terms).innerJoin(academicYears, eq(academicYears.id, terms.academicYearId)).where(eq(terms.id, termId)),
      db.select().from(schoolSettings).limit(1),
      db
        .select({
          subject: subjects.name,
          classScore: resultPositions.classScore,
          examScore: resultPositions.examScore,
          total: resultPositions.total,
          grade: resultPositions.grade,
          remark: resultPositions.remark,
          position: resultPositions.position,
        })
        .from(subjects)
        .leftJoin(resultPositions, and(eq(resultPositions.subjectId, subjects.id), eq(resultPositions.studentId, studentId), eq(resultPositions.termId, termId)))
        .orderBy(asc(subjects.sortOrder)),
      db.select().from(studentTermAttendance).where(and(eq(studentTermAttendance.studentId, studentId), eq(studentTermAttendance.termId, termId))),
      db.select().from(reportCards).where(and(eq(reportCards.studentId, studentId), eq(reportCards.termId, termId))),
      db.select({ n: sql<number>`count(*)::int` }).from(students).where(and(eq(students.classId, student.classId ?? studentId), eq(students.status, 'active'))),
    ]);
    if (!term) throw new NotFoundException('Term not found');
    const scored = subjectRows.filter((r) => r.total !== null);
    // Overall position: rank by total of all subjects among classmates.
    const overall = student.classId
      ? (
          await db.execute<{ position: number }>(sql`
            select position from (
              select student_id, rank() over (order by sum(total) desc)::int as position
              from result_positions where class_id = ${student.classId}::uuid and term_id = ${termId}::uuid
              group by student_id
            ) r where student_id = ${studentId}::uuid
          `)
        ).rows[0]?.position ?? null
      : null;
    return {
      school: settings,
      student: { ...student.s, className: student.className },
      term,
      classSize: size.n,
      subjects: subjectRows,
      totalScore: scored.reduce((a, r) => a + (r.total ?? 0), 0),
      average: scored.length ? Math.round(scored.reduce((a, r) => a + (r.total ?? 0), 0) / scored.length) : null,
      overallPosition: overall,
      attendance: attendance ?? null,
      remarks: card ?? null,
    };
  }

  async remarks(studentId: string, body: SaveReportCardRemarks, actor: CurrentUser) {
    const termId = await this.termId(body.termId);
    const { termId: _t, ...fields } = body;
    const [student] = await this.database.db.select({ classId: students.classId }).from(students).where(eq(students.id, studentId));
    if (!student?.classId) throw new NotFoundException('Student not found or not in a class');
    const [card] = await this.database.db
      .insert(reportCards)
      .values({ studentId, termId, classId: student.classId, ...fields })
      .onConflictDoUpdate({ target: [reportCards.studentId, reportCards.termId], set: fields })
      .returning();
    await this.audit.record(this.database.db, actor, 'report_card.remarks', 'students', studentId, body);
    return card;
  }

  /** Release report cards for a class: learners and parents can now see them; results lock. */
  async release(body: ReleaseReportCards, actor: CurrentUser) {
    const termId = await this.termId(body.termId);
    return this.database.db.transaction(async (tx) => {
      const roll = await tx
        .select({ id: students.id, userId: students.userId })
        .from(students)
        .where(and(eq(students.classId, body.classId), eq(students.status, 'active')));
      if (!roll.length) throw new BadRequestException('This class has no learners.');
      await tx
        .insert(reportCards)
        .values(roll.map((s) => ({ studentId: s.id, termId, classId: body.classId, releasedAt: new Date() })))
        .onConflictDoUpdate({ target: [reportCards.studentId, reportCards.termId], set: { releasedAt: sql`coalesce(${reportCards.releasedAt}, now())` } });
      await this.notifier.notify(tx, roll.map((s) => s.userId), { title: 'Your report card is ready', href: '/student/results' });
      await this.audit.record(tx, actor, 'report_card.release', 'classes', body.classId, { termId, learners: roll.length });
      return { released: roll.length };
    });
  }
}

