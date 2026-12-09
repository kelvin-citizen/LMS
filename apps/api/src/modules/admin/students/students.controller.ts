import { Body, Controller, Get, Header, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { RequirePermission, User } from '../../../common/auth/current-user';
import { ZodPipe } from '../../../common/zod.pipe';
import type { CurrentUser } from '../../../types/auth';
import type { CreateStudent, ListStudents, UpdateStudent } from '../../../types/students';
import { createStudent, listStudents, updateStudent } from './students.dto';
import { StudentsService } from './students.service';

@RequirePermission('students')
@Controller('admin/students')
export class StudentsController {
  constructor(private readonly students: StudentsService) {}

  /** GET /admin/students?classId&status&feeStatus&q&page&pageSize */
  @Get()
  list(@Query(new ZodPipe(listStudents)) q: ListStudents) {
    return this.students.listCurrentTerm(q);
  }

  @Get('export.csv')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="students.csv"')
  export(@Query(new ZodPipe(listStudents)) q: ListStudents) {
    return this.students.exportCsvCurrentTerm(q);
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.students.get(id);
  }

  @Post()
  create(@Body(new ZodPipe(createStudent)) body: CreateStudent, @User() user: CurrentUser) {
    return this.students.create(body, user);
  }

  /** Edit details, move class, withdraw / graduate, update the primary guardian. */
  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(updateStudent)) body: UpdateStudent, @User() user: CurrentUser) {
    return this.students.update(id, body, user);
  }
}
