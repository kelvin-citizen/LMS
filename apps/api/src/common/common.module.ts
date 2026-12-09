import { Global, Module } from '@nestjs/common';
import { AuditService } from './audit.service';
import { NotifierService } from './notifier.service';
import { OutboxService } from './outbox.service';
import { SchoolService } from './school.service';

@Global()
@Module({
  providers: [SchoolService, AuditService, OutboxService, NotifierService],
  exports: [SchoolService, AuditService, OutboxService, NotifierService],
})
export class CommonModule {}
