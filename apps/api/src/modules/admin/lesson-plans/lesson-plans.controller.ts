import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { RequirePermission, User } from '../../../common/auth/current-user';
import { ZodPipe } from '../../../common/zod.pipe';
import type { CurrentUser } from '../../../types/auth';
import type { ApproveLessonPlan, ListLessonPlans, ReturnLessonPlan } from '../../../types/lesson-plans';
import { approveLessonPlan, listLessonPlans, returnLessonPlan } from './lesson-plans.dto';
import { LessonPlansService } from './lesson-plans.service';

@RequirePermission('lesson_plan_approval')
@Controller('admin/lesson-plans')
export class LessonPlansController {
  constructor(private readonly lessonPlans: LessonPlansService) {}

  /** Plans to review (drafts are never shown: they are the teacher's own). */
  @Get()
  list(@Query(new ZodPipe(listLessonPlans)) f: ListLessonPlans) {
    return this.lessonPlans.list(f);
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.lessonPlans.get(id);
  }

  @Post(':id/approve')
  approve(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(approveLessonPlan)) body: ApproveLessonPlan, @User() actor: CurrentUser) {
    return this.lessonPlans.approve(id, body, actor);
  }

  /** Send back to the teacher with what to change. A comment is required. */
  @Post(':id/return')
  return(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(returnLessonPlan)) body: ReturnLessonPlan, @User() actor: CurrentUser) {
    return this.lessonPlans.return(id, body, actor);
  }
}
