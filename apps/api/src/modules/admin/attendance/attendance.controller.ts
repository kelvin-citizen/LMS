import { Body, Controller, Get, Put, Query } from '@nestjs/common';
import { RequirePermission, User } from '../../../common/auth/current-user';
import { ZodPipe } from '../../../common/zod.pipe';
import type { AttendanceOverviewQuery, RegisterQuery, SaveRegister } from '../../../types/attendance';
import type { CurrentUser } from '../../../types/auth';
import { attendanceOverviewQuery, registerQuery, saveRegister } from './attendance.dto';
import { AttendanceService } from './attendance.service';

@RequirePermission('attendance')
@Controller('admin/attendance')
export class AttendanceController {
  constructor(private readonly attendance: AttendanceService) {}

  /** Every class for a day: register taken or not, and present / absent / late counts. */
  @Get('overview')
  overview(@Query(new ZodPipe(attendanceOverviewQuery)) q: AttendanceOverviewQuery) {
    return this.attendance.overview(q);
  }

  /** The register for one class and day: every active learner with their mark (null = not marked). */
  @Get()
  register(@Query(new ZodPipe(registerQuery)) q: RegisterQuery) {
    return this.attendance.register(q);
  }

  /** Save a whole register at once. Re-saving the same day updates the marks. */
  @Put()
  save(@Body(new ZodPipe(saveRegister)) body: SaveRegister, @User() actor: CurrentUser) {
    return this.attendance.save(body, actor);
  }
}
