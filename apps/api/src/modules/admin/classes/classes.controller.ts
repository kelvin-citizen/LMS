import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Put } from '@nestjs/common';
import { RequirePermission, User } from '../../../common/auth/current-user';
import { ZodPipe } from '../../../common/zod.pipe';
import type { CurrentUser } from '../../../types/auth';
import type { CreateClass, SetClassSubjects, UpdateClass } from '../../../types/classes';
import { createClass, setClassSubjects, updateClass } from './classes.dto';
import { ClassesService } from './classes.service';

@RequirePermission('students')
@Controller('admin/classes')
export class ClassesController {
  constructor(private readonly classes: ClassesService) {}

  /** Classes with size, girls and boys, and class teacher. */
  @Get()
  list() {
    return this.classes.list();
  }

  /** Class page: details, roster (with fees and attendance), subject teachers and timetable. */
  @Get(':id')
  get(@Param('id', ParseUUIDPipe) classId: string) {
    return this.classes.get(classId);
  }

  @Post()
  create(@Body(new ZodPipe(createClass)) body: CreateClass, @User() actor: CurrentUser) {
    return this.classes.create(body, actor);
  }

  /** Edit details or archive (`archived: true`). A class with learners cannot be archived. */
  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) classId: string, @Body(new ZodPipe(updateClass)) body: UpdateClass, @User() actor: CurrentUser) {
    return this.classes.update(classId, body, actor);
  }

  /** Set the subjects taught in the class and who teaches each. Replaces the whole list. */
  @Put(':id/subjects')
  setSubjects(@Param('id', ParseUUIDPipe) classId: string, @Body(new ZodPipe(setClassSubjects)) body: SetClassSubjects, @User() actor: CurrentUser) {
    return this.classes.setSubjects(classId, body, actor);
  }
}
