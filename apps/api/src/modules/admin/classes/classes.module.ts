import { Module } from '@nestjs/common';
import { StudentsModule } from '../students/students.module';
import { TimetableModule } from '../timetable/timetable.module';
import { ClassesController } from './classes.controller';
import { ClassesService } from './classes.service';

/** Admin › Classes: /admin/classes. */
@Module({
  imports: [StudentsModule, TimetableModule],
  controllers: [ClassesController],
  providers: [ClassesService],
  exports: [ClassesService],
})
export class ClassesModule {}
