import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { RequirePermission, User } from '../../../common/auth/current-user';
import { ZodPipe } from '../../../common/zod.pipe';
import type { AddEnquiryNote, ListEnquiries, UpdateEnquiry } from '../../../types/admissions';
import type { CurrentUser } from '../../../types/auth';
import type { CreateStudent } from '../../../types/students';
import { createStudent } from '../students/students.dto';
import { addEnquiryNote, listEnquiries, updateEnquiry } from './admissions.dto';
import { AdmissionsService } from './admissions.service';

/** Enquiries from the website (admissions, school visits, Digital Skills). */
@RequirePermission('students')
@Controller('admin/enquiries')
export class AdmissionsController {
  constructor(private readonly admissions: AdmissionsService) {}

  @Get()
  list(@Query(new ZodPipe(listEnquiries)) f: ListEnquiries) {
    return this.admissions.list(f);
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.admissions.get(id);
  }

  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(updateEnquiry)) body: UpdateEnquiry, @User() actor: CurrentUser) {
    return this.admissions.update(id, body, actor);
  }

  @Post(':id/notes')
  addNote(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(addEnquiryNote)) body: AddEnquiryNote, @User() actor: CurrentUser) {
    return this.admissions.addNote(id, body, actor);
  }

  /** Admit the child from an admission enquiry: creates the learner and closes the enquiry. */
  @Post(':id/enrol')
  enrol(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(createStudent)) body: CreateStudent, @User() actor: CurrentUser) {
    return this.admissions.enrol(id, body, actor);
  }
}
