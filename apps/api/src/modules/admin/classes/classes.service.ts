import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, eq, isNull, sql } from 'drizzle-orm';
import { AuditService } from '../../../common/audit.service';
import { SchoolService } from '../../../common/school.service';
import { DatabaseService } from '../../../database/database.service';
import { classes, classSubjects, staff, subjects } from '../../../db';
import type { CurrentUser } from '../../../types/auth';
import type { CreateClass, SetClassSubjects, UpdateClass } from '../../../types/classes';
import { StudentsService } from '../students/students.service';
import { TimetableService } from '../timetable/timetable.service';

@Injectable()
export class ClassesService {
  constructor(
    private readonly database: DatabaseService,
    private readonly school: SchoolService,
    private readonly audit: AuditService,
    private readonly students: StudentsService,
    private readonly timetable: TimetableService,
  ) {}

  /** Classes with size, girls and boys, and class teacher. */
  list() {
    return this.database.db
      .select({
        id: classes.id,
        code: classes.code,
        name: classes.name,
        level: classes.level,
        room: classes.room,
        capacity: classes.capacity,
        sortOrder: classes.sortOrder,
        classTeacherId: classes.classTeacherId,
        classTeacher: sql<string | null>`nullif(concat_ws(' ', ${staff.title}, ${staff.fullName}), '')`,
        size: sql<number>`(select count(*)::int from students s where s.class_id = ${classes.id} and s.status = 'active')`,
        girls: sql<number>`(select count(*)::int from students s where s.class_id = ${classes.id} and s.status = 'active' and s.gender = 'female')`,
        boys: sql<number>`(select count(*)::int from students s where s.class_id = ${classes.id} and s.status = 'active' and s.gender = 'male')`,
      })
      .from(classes)
      .leftJoin(staff, eq(staff.id, classes.classTeacherId))
      .where(isNull(classes.archivedAt))
      .orderBy(asc(classes.sortOrder));
  }

  /** Class page: details, roster (with fees and attendance), subject teachers and timetable. */
  async get(classId: string) {
    const db = this.database.db;
    const [cls] = await db
      .select({ cls: classes, teacherName: staff.fullName, teacherTitle: staff.title })
      .from(classes)
      .leftJoin(staff, eq(staff.id, classes.classTeacherId))
      .where(eq(classes.id, classId));
    if (!cls) throw new NotFoundException('Class not found');
    const term = await this.school.currentTerm();
    const [roster, subjectRows, timetable] = await Promise.all([
      this.students.list({ classId, status: 'active', page: 1, pageSize: 200 }, term.id, { all: true }),
      this.subjectTeachers(classId),
      this.timetable.forClass(classId, term.id),
    ]);
    return {
      ...cls.cls,
      classTeacher: cls.cls.classTeacherId ? { id: cls.cls.classTeacherId, name: [cls.teacherTitle, cls.teacherName].filter(Boolean).join(' ') } : null,
      students: roster.items,
      subjects: subjectRows,
      timetable,
    };
  }

  async create(body: CreateClass, actor: CurrentUser) {
    return this.database.db.transaction(async (tx) => {
      const sortOrder = body.sortOrder ?? (await tx.execute<{ n: number }>(sql`select coalesce(max(sort_order), -1) + 1 as n from classes`)).rows[0].n;
      const [cls] = await tx.insert(classes).values({ ...body, sortOrder }).returning();
      // Every class starts with every subject, no teacher yet.
      const all = await tx.select({ id: subjects.id }).from(subjects);
      if (all.length) await tx.insert(classSubjects).values(all.map((s) => ({ classId: cls.id, subjectId: s.id })));
      await this.audit.record(tx, actor, 'class.create', 'classes', cls.id, body);
      return cls;
    });
  }

  /** Edit details or archive (`archived: true`). A class with learners cannot be archived. */
  async update(classId: string, body: UpdateClass, actor: CurrentUser) {
    return this.database.db.transaction(async (tx) => {
      const { archived, ...fields } = body;
      if (archived) {
        const n = await tx.execute<{ n: number }>(sql`select count(*)::int as n from students where class_id = ${classId} and status = 'active'`);
        if (n.rows[0].n > 0) throw new BadRequestException('Move the learners to another class before archiving this one.');
      }
      const [cls] = await tx
        .update(classes)
        .set({ ...fields, ...(archived !== undefined && { archivedAt: archived ? new Date() : null }) })
        .where(eq(classes.id, classId))
        .returning();
      if (!cls) throw new NotFoundException('Class not found');
      await this.audit.record(tx, actor, 'class.update', 'classes', classId, body);
      return cls;
    });
  }

  /** Set the subjects taught in the class and who teaches each. Replaces the whole list. */
  async setSubjects(classId: string, body: SetClassSubjects, actor: CurrentUser) {
    await this.database.db.transaction(async (tx) => {
      const [cls] = await tx.select({ id: classes.id }).from(classes).where(eq(classes.id, classId));
      if (!cls) throw new NotFoundException('Class not found');
      await tx.delete(classSubjects).where(eq(classSubjects.classId, classId));
      if (body.subjects.length) await tx.insert(classSubjects).values(body.subjects.map((s) => ({ classId, ...s })));
      // Keep the timetable's teacher in step with the subject teacher.
      await tx.execute(sql`
        update timetable_slots ts set teacher_id = cs.teacher_id
        from class_subjects cs
        where ts.class_id = ${classId} and cs.class_id = ts.class_id and cs.subject_id = ts.subject_id
          and ts.teacher_id is distinct from cs.teacher_id
      `);
      await this.audit.record(tx, actor, 'class.subjects', 'classes', classId, body);
    });
    return this.subjectTeachers(classId);
  }

  private subjectTeachers(classId: string) {
    return this.database.db
      .select({
        subjectId: subjects.id,
        code: subjects.code,
        subject: subjects.name,
        teacherId: classSubjects.teacherId,
        teacher: sql<string | null>`nullif(concat_ws(' ', ${staff.title}, ${staff.fullName}), '')`,
      })
      .from(classSubjects)
      .innerJoin(subjects, eq(subjects.id, classSubjects.subjectId))
      .leftJoin(staff, eq(staff.id, classSubjects.teacherId))
      .where(and(eq(classSubjects.classId, classId)))
      .orderBy(asc(subjects.sortOrder));
  }
}
