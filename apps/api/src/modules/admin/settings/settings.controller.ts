import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Put, Query } from '@nestjs/common';
import { RequirePermission, User } from '../../../common/auth/current-user';
import { ZodPipe } from '../../../common/zod.pipe';
import type { CurrentUser } from '../../../types/auth';
import type { CreateAcademicYear, ListAccounts, SetAccountStatus, SetRolePermissions, SetStudentAccount, TermDates, UpdateSettings } from '../../../types/settings';
import { createAcademicYear, listAccounts, setAccountStatus, setRolePermissions, setStudentAccount, termDates, updateSettings } from './settings.dto';
import { SettingsService } from './settings.service';

@RequirePermission('settings')
@Controller('admin')
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Get('settings')
  get() {
    return this.settings.get();
  }

  @Patch('settings')
  update(@Body(new ZodPipe(updateSettings)) body: UpdateSettings, @User() actor: CurrentUser) {
    return this.settings.update(body, actor);
  }

  @Get('academic-years')
  years() {
    return this.settings.years();
  }

  /** New academic year with its three terms. It does not become current until a term is made current. */
  @Post('academic-years')
  createYear(@Body(new ZodPipe(createAcademicYear)) body: CreateAcademicYear, @User() actor: CurrentUser) {
    return this.settings.createYear(body, actor);
  }

  @Patch('terms/:id')
  updateTerm(@Param('id', ParseUUIDPipe) termId: string, @Body(new ZodPipe(termDates)) body: TermDates, @User() actor: CurrentUser) {
    return this.settings.updateTerm(termId, body, actor);
  }

  /**
   * Start a term: it becomes the current term (and its year the current year). If it has no fee
   * schedule yet, the previous current term's amounts are copied, and every learner is billed.
   */
  @Post('terms/:id/make-current')
  makeCurrent(@Param('id', ParseUUIDPipe) termId: string, @User() actor: CurrentUser) {
    return this.settings.makeCurrent(termId, actor);
  }

  /** What each role can open in the admin portal. Administrators can open everything. */
  @Get('roles')
  roles() {
    return this.settings.roles();
  }

  @Put('roles/:role/permissions')
  setRole(@Param('role') role: string, @Body(new ZodPipe(setRolePermissions)) body: SetRolePermissions, @User() actor: CurrentUser) {
    return this.settings.setRole(role, body, actor);
  }

  /** Every sign-in account, with the person it belongs to. */
  @Get('accounts')
  accounts(@Query(new ZodPipe(listAccounts)) f: ListAccounts) {
    return this.settings.accounts(f);
  }

  /** Re-send the set-up link (invited) or a reset link (active). */
  @Post('accounts/:id/send-link')
  sendLink(@Param('id', ParseUUIDPipe) userId: string, @User() actor: CurrentUser) {
    return this.settings.sendLink(userId, actor);
  }

  /** Pause or restore a parent or learner account. Staff use Staff › Pause access. */
  @Patch('accounts/:id')
  setStatus(@Param('id', ParseUUIDPipe) userId: string, @Body(new ZodPipe(setAccountStatus)) body: SetAccountStatus, @User() actor: CurrentUser) {
    return this.settings.setStatus(userId, body, actor);
  }

  /**
   * Learner portal account: signs in with the admission number and a password the school gives
   * them. Calling again resets the password.
   */
  @Put('accounts/student/:studentId')
  studentAccount(@Param('studentId', ParseUUIDPipe) studentId: string, @Body(new ZodPipe(setStudentAccount)) body: SetStudentAccount, @User() actor: CurrentUser) {
    return this.settings.studentAccount(studentId, body, actor);
  }

  /** Parent portal account: signs in with their phone number; gets a set-up link by email if they have one. */
  @Post('accounts/guardian/:guardianId')
  guardianAccount(@Param('guardianId', ParseUUIDPipe) guardianId: string, @User() actor: CurrentUser) {
    return this.settings.guardianAccount(guardianId, actor);
  }
}
