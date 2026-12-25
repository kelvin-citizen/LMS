import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { RequirePermission, User } from '../../../common/auth/current-user';
import { ZodPipe } from '../../../common/zod.pipe';
import type { CurrentUser } from '../../../types/auth';
import type { CreateStaff, ListStaff, PauseStaff, UpdateStaff } from '../../../types/staff';
import { createStaff, listStaff, pauseStaff, updateStaff } from './staff.dto';
import { StaffService } from './staff.service';

@RequirePermission('staff')
@Controller('admin/staff')
export class StaffController {
  constructor(private readonly staff: StaffService) {}

  /** Staff list with the class each person leads and how many subject classes they teach. */
  @Get()
  list(@Query(new ZodPipe(listStaff)) f: ListStaff) {
    return this.staff.list(f);
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.staff.get(id);
  }

  /** Adds the staff member and their sign-in account, and sends a set-up link. */
  @Post()
  create(@Body(new ZodPipe(createStaff)) body: CreateStaff, @User() actor: CurrentUser) {
    return this.staff.create(body, actor);
  }

  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(updateStaff)) body: UpdateStaff, @User() actor: CurrentUser) {
    return this.staff.update(id, body, actor);
  }

  /** Pause access: signs them out everywhere and blocks sign-in. Their records stay. */
  @Post(':id/pause')
  pause(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(pauseStaff)) body: PauseStaff, @User() actor: CurrentUser) {
    return this.staff.pause(id, body, actor);
  }

  @Post(':id/restore')
  restore(@Param('id', ParseUUIDPipe) id: string, @User() actor: CurrentUser) {
    return this.staff.restore(id, actor);
  }

  /** Emails a password reset link (or a fresh invite if they never finished setting up). */
  @Post(':id/reset-password')
  resetPassword(@Param('id', ParseUUIDPipe) id: string, @User() actor: CurrentUser) {
    return this.staff.resetPassword(id, actor);
  }
}
