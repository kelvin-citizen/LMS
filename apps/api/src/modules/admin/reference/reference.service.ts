import { Injectable } from '@nestjs/common';
import { asc, eq, isNull } from 'drizzle-orm';
import { SchoolService } from '../../../common/school.service';
import { DatabaseService } from '../../../database/database.service';
import { classes, gradeBands, periods, staff, subjects } from '../../../db';

/** Small lists for dropdowns and labels across the admin portal, in one call. */
@Injectable()
export class ReferenceService {
  constructor(
    private readonly database: DatabaseService,
    private readonly school: SchoolService,
  ) {}

  async all() {
    const db = this.database.db;
    const [term, subjectList, classList, periodList, bands, staffList] = await Promise.all([
      this.school.currentTerm().catch(() => null),
      db.select().from(subjects).orderBy(asc(subjects.sortOrder)),
      db
        .select({ id: classes.id, code: classes.code, name: classes.name, level: classes.level, teacherId: classes.classTeacherId })
        .from(classes)
        .where(isNull(classes.archivedAt))
        .orderBy(asc(classes.sortOrder)),
      db.select().from(periods).orderBy(asc(periods.period)),
      db.select().from(gradeBands).orderBy(asc(gradeBands.grade)),
      db
        .select({ id: staff.id, name: staff.fullName, title: staff.title, role: staff.role })
        .from(staff)
        .where(eq(staff.active, true))
        .orderBy(asc(staff.fullName)),
    ]);
    return { currentTerm: term, subjects: subjectList, classes: classList, periods: periodList, gradeBands: bands, staff: staffList };
  }
}
