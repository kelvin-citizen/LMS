import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, desc, eq, ilike, or, sql, type SQL } from 'drizzle-orm';
import { AuditService } from '../../../common/audit.service';
import { like } from '../../../common/format';
import { NotifierService } from '../../../common/notifier.service';
import { SchoolService } from '../../../common/school.service';
import { DatabaseService } from '../../../database/database.service';
import { classes, lessonPlans, staff, subjects } from '../../../db';
import type { CurrentUser } from '../../../types/auth';
import type { Database, Transaction } from '../../../types/database';
import type { ApproveLessonPlan, ListLessonPlans, ReturnLessonPlan } from '../../../types/lesson-plans';

/** Reviewing teachers' lesson plans. */
@Injectable()
export class LessonPlansService {
  constructor(
    private readonly database: DatabaseService,
    private readonly school: SchoolService,
    private readonly audit: AuditService,
    private readonly notifier: NotifierService,
  ) {}

  private select(db: Database | Transaction = this.database.db) {
    return db
      .select({
        plan: lessonPlans,
        teacher: sql<string>`concat_ws(' ', ${staff.title}, ${staff.fullName})`,
        teacherUserId: staff.userId,
        className: classes.name,
        subject: subjects.name,
      })
      .from(lessonPlans)
      .innerJoin(staff, eq(staff.id, lessonPlans.teacherId))
      .innerJoin(classes, eq(classes.id, lessonPlans.classId))
      .innerJoin(subjects, eq(subjects.id, lessonPlans.subjectId));
  }

  /** Plans to review (drafts are never shown: they are the teacher's own). */
  async list(f: ListLessonPlans) {
    const term = await this.school.currentTerm();
    const where: (SQL | undefined)[] = [
      eq(lessonPlans.termId, term.id),
      f.status === 'all' ? sql`${lessonPlans.status} <> 'draft'` : eq(lessonPlans.status, f.status),
      f.teacherId ? eq(lessonPlans.teacherId, f.teacherId) : undefined,
      f.classId ? eq(lessonPlans.classId, f.classId) : undefined,
      f.week ? eq(lessonPlans.week, f.week) : undefined,
    ];
    if (f.q) where.push(or(ilike(lessonPlans.topic, like(f.q)), ilike(staff.fullName, like(f.q))));
    const [rows, counts] = await Promise.all([
      this.select()
        .where(and(...where))
        .orderBy(desc(lessonPlans.week), asc(lessonPlans.submittedAt)),
      this.database.db
        .select({ status: lessonPlans.status, n: sql<number>`count(*)::int` })
        .from(lessonPlans)
        .where(and(eq(lessonPlans.termId, term.id), sql`${lessonPlans.status} <> 'draft'`))
        .groupBy(lessonPlans.status),
    ]);
    return {
      counts: Object.fromEntries(counts.map((c) => [c.status, c.n])),
      items: rows.map((r) => ({ ...r.plan, teacher: r.teacher, className: r.className, subject: r.subject })),
    };
  }

  async get(planId: string) {
    const [r] = await this.select().where(eq(lessonPlans.id, planId));
    if (!r || r.plan.status === 'draft') throw new NotFoundException('Lesson plan not found');
    return { ...r.plan, teacher: r.teacher, className: r.className, subject: r.subject };
  }

  approve(planId: string, body: ApproveLessonPlan, actor: CurrentUser) {
    return this.review(planId, 'approved', body.feedback ?? null, actor);
  }

  /** Send back to the teacher with what to change. A comment is required. */
  return(planId: string, body: ReturnLessonPlan, actor: CurrentUser) {
    return this.review(planId, 'returned', body.feedback, actor);
  }

  private async review(planId: string, status: 'approved' | 'returned', feedback: string | null, actor: CurrentUser) {
    return this.database.db.transaction(async (tx) => {
      const [r] = await this.select(tx).where(eq(lessonPlans.id, planId)).for('update', { of: lessonPlans });
      if (!r) throw new NotFoundException('Lesson plan not found');
      if (r.plan.status !== 'submitted') throw new BadRequestException(`This plan is ${r.plan.status}, not waiting for review.`);
      const [plan] = await tx
        .update(lessonPlans)
        .set({ status, feedback, reviewedBy: actor.staffId, reviewedAt: new Date() })
        .where(eq(lessonPlans.id, planId))
        .returning();
      await this.notifier.notify(tx, [r.teacherUserId], {
        title: status === 'approved' ? 'Lesson plan approved' : 'Lesson plan returned',
        detail: `${r.className} · ${r.subject} · Week ${r.plan.week}${feedback ? ` · ${feedback.slice(0, 80)}` : ''}`,
        href: '/staff/lesson-plans',
      });
      await this.audit.record(tx, actor, `lesson_plan.${status === 'approved' ? 'approve' : 'return'}`, 'lesson_plans', planId, { feedback });
      return plan;
    });
  }
}
