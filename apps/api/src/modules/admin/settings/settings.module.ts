import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module';
import { SettingsController } from './settings.controller';
import { SettingsService } from './settings.service';

/** Admin › Settings: /admin/settings, /admin/academic-years, /admin/terms, /admin/roles, /admin/accounts. */
@Module({
  imports: [AuthModule],
  controllers: [SettingsController],
  providers: [SettingsService],
  exports: [SettingsService],
})
export class SettingsModule {}
