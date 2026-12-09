import { Module } from '@nestjs/common';
import { AdmissionsModule } from './admin/admissions/admissions.module';
import { AnnouncementsModule } from './admin/announcements/announcements.module';
import { AttendanceModule } from './admin/attendance/attendance.module';
import { ClassesModule } from './admin/classes/classes.module';
import { DashboardModule } from './admin/dashboard/dashboard.module';
import { FeesModule } from './admin/fees/fees.module';
import { LessonPlansModule } from './admin/lesson-plans/lesson-plans.module';
import { MessagesModule } from './admin/messages/messages.module';
import { NewsModule } from './admin/news/news.module';
import { ReferenceModule } from './admin/reference/reference.module';
import { ResultsModule } from './admin/results/results.module';
import { SettingsModule } from './admin/settings/settings.module';
import { StaffModule } from './admin/staff/staff.module';
import { StudentsModule } from './admin/students/students.module';
import { TimetableModule } from './admin/timetable/timetable.module';

/**
 * Everything behind /api/v1/admin. Each area is its own module (controller + service + dto);
 * each controller checks its own permission (docs/backend-plan.md §2).
 */
@Module({
  imports: [
    DashboardModule,
    ReferenceModule,
    StudentsModule,
    StaffModule,
    AdmissionsModule,
    ClassesModule,
    TimetableModule,
    AttendanceModule,
    ResultsModule,
    LessonPlansModule,
    FeesModule,
    MessagesModule,
    AnnouncementsModule,
    NewsModule,
    SettingsModule,
  ],
})
export class AdminModule {}
