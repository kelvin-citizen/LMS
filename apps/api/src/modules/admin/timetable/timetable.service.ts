import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { and, asc, eq, sql } from 'drizzle-orm';
import { AuditService } from '../../../common/audit.service';
import { SchoolService } from '../../../common/school.service';
import { DatabaseService } from '../../../database/database.service';
import { classes, classSubjects, periods, staff, subjects, timetableSlots } from '../../../db';
import type { CurrentUser } from '../../../types/auth';
import type { Transaction } from '../../../types/database';
import type { ClassTimetableQuery, Day, SaveTimetableWeek, SlotInput } from '../../../types/timetable';

@Injectable()
export class TimetableService {
  constructor(
    private readonly database: DatabaseService,
    private readonly school: SchoolService,
    private readonly audit: AuditService,
  ) {}

  /** GET /admin/timetable: one class's week, with the period times. */
  async classWeek(q: ClassTimetableQuery) {
    const termId = q.termId ?? (await this.school.currentTerm()).id;
    const [periods, slots] = await Promise.all([this.periods(), this.forClass(q.classId, termId)]);
    return { termId, periods, slots };
  }

  /** GET /admin/timetable/teacher/:staffId: one teacher's week this term. */
  async teacherWeek(staffId: string) {
    const term = await this.school.currentTerm();
    const [periods, slots] = await Promise.all([this.periods(), this.forTeacher(staffId, term.id)]);
    return { termId: term.id, periods, slots };
  }

  /** Save the class's whole week. A teacher clash returns 409 listing every clash. */
  async save(classId: string, body: SaveTimetableWeek, actor: CurrentUser) {
    const termId = body.termId ?? (await this.school.currentTerm()).id;
    const result = await this.database.db.transaction(async (tx) => {
      const r = await this.saveWeek(tx, classId, termId, body.slots);
      if (!r.ok) throw new ConflictException({ statusCode: 409, message: 'Some teachers are already teaching another class in those periods.', clashes: r.clashes });
      await this.audit.record(tx, actor, 'timetable.save', 'classes', classId, { termId, lessons: r.saved });
      return r;
    });
    return { saved: result.saved, slots: await this.forClass(classId, termId) };
  }

  forClass(classId: string, termId: string) {
    return this.database.db
      .select({
        day: timetableSlots.day,
        period: timetableSlots.period,
        subjectId: subjects.id,
        subject: subjects.name,
        subjectCode: subjects.code,
        teacherId: timetableSlots.teacherId,
        teacher: sql<string | null>`nullif(concat_ws(' ', ${staff.title}, ${staff.fullName}), '')`,
      })
      .from(timetableSlots)
      .innerJoin(subjects, eq(subjects.id, timetableSlots.subjectId))
      .leftJoin(staff, eq(staff.id, timetableSlots.teacherId))
      .where(and(eq(timetableSlots.classId, classId), eq(timetableSlots.termId, termId)))
      .orderBy(asc(timetableSlots.day), asc(timetableSlots.period));
  }

  forTeacher(staffId: string, termId: string) {
    return this.database.db
      .select({
        day: timetableSlots.day,
        period: timetableSlots.period,
        classId: classes.id,
        className: classes.name,
        subject: subjects.name,
      })
      .from(timetableSlots)
      .innerJoin(subjects, eq(subjects.id, timetableSlots.subjectId))
      .innerJoin(classes, eq(classes.id, timetableSlots.classId))
      .where(and(eq(timetableSlots.teacherId, staffId), eq(timetableSlots.termId, termId)))
      .orderBy(asc(timetableSlots.day), asc(timetableSlots.period));
  }

  periods() {
    return this.database.db.select().from(periods).orderBy(asc(periods.period));
  }

  /**
   * Replace a class's whole week. Each lesson's teacher comes from the class's subject teachers.
   * Reports every teacher clash at once (409) instead of failing on the first.
   */
  async saveWeek(tx: Transaction, classId: string, termId: string, slots: SlotInput[]) {
    const seen = new Set<string>();
    for (const s of slots) {
      const key = `${s.day}-${s.period}`;
      if (seen.has(key)) throw new BadRequestException(`${s.day} period ${s.period} appears twice.`);
      seen.add(key);
    }
    const teacherOf = new Map(
      (await tx.select({ subjectId: classSubjects.subjectId, teacherId: classSubjects.teacherId }).from(classSubjects).where(eq(classSubjects.classId, classId))).map((r) => [
        r.subjectId,
        r.teacherId,
      ]),
    );
    const rows = slots
      .filter((s): s is SlotInput & { subjectId: string } => !!s.subjectId)
      .map((s) => {
        if (!teacherOf.has(s.subjectId)) throw new BadRequestException('A subject in the week is not taught in this class. Add it under the class subjects first.');
        return { termId, classId, day: s.day, period: s.period, subjectId: s.subjectId, teacherId: teacherOf.get(s.subjectId) ?? null };
      });

    await tx.delete(timetableSlots).where(and(eq(timetableSlots.classId, classId), eq(timetableSlots.termId, termId)));
    const taught = rows.filter((r) => r.teacherId);
    const clashes = taught.length
      ? await tx.execute<{ day: Day; period: number; teacher: string; other_class: string }>(sql`
          select ts.day, ts.period, concat_ws(' ', st.title, st.full_name) as teacher, c.name as other_class
          from timetable_slots ts
          join staff st on st.id = ts.teacher_id
          join classes c on c.id = ts.class_id
          where ts.term_id = ${termId}::uuid and (ts.teacher_id, ts.day, ts.period) in (
            ${sql.join(
              taught.map((r) => sql`(${r.teacherId}::uuid, ${r.day}::weekday, ${r.period}::smallint)`),
              sql`, `,
            )}
          )
        `)
      : { rows: [] };
    if (clashes.rows.length) {
      return { ok: false as const, clashes: clashes.rows.map((c) => ({ day: c.day, period: c.period, teacher: c.teacher, otherClass: c.other_class })) };
    }
    if (rows.length) await tx.insert(timetableSlots).values(rows);
    return { ok: true as const, saved: rows.length };
  }
}
