import { Body, Controller, Get, Param, ParseUUIDPipe, Put, Query } from '@nestjs/common';
import { RequirePermission, User } from '../../../common/auth/current-user';
import { ZodPipe } from '../../../common/zod.pipe';
import type { CurrentUser } from '../../../types/auth';
import type { ClassTimetableQuery, SaveTimetableWeek } from '../../../types/timetable';
import { classTimetableQuery, saveTimetableWeek } from './timetable.dto';
import { TimetableService } from './timetable.service';

@RequirePermission('students')
@Controller('admin/timetable')
export class TimetableController {
  constructor(private readonly timetable: TimetableService) {}

  @Get()
  get(@Query(new ZodPipe(classTimetableQuery)) q: ClassTimetableQuery) {
    return this.timetable.classWeek(q);
  }

  @Get('teacher/:staffId')
  teacher(@Param('staffId', ParseUUIDPipe) staffId: string) {
    return this.timetable.teacherWeek(staffId);
  }

  /** Save the class's whole week. A teacher clash returns 409 listing every clash. */
  @Put(':classId')
  save(@Param('classId', ParseUUIDPipe) classId: string, @Body(new ZodPipe(saveTimetableWeek)) body: SaveTimetableWeek, @User() actor: CurrentUser) {
    return this.timetable.save(classId, body, actor);
  }
}
