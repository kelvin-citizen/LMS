import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { SessionGuard } from './common/auth/session.guard';
import { CommonModule } from './common/common.module';
import { AllErrorsFilter } from './common/errors.filter';
import { DatabaseModule } from './database/database.module';
import { HealthController } from './health/health.controller';
import { AdminModule } from './modules/admin.module';
import { AuthModule } from './modules/auth/auth.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { PublicModule } from './modules/public/public.module';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    // Distributed tracing, auto-correlated logs, request/job metrics, error
    // telemetry, alarms, and more — out of the box. Sign up at https://observe.nestjs.com
    ObserveModule.forRoot({
      appKey: 'YOUR_APP_KEY',
      appSecret: 'YOUR_APP_SECRET',
      serviceId: 'api',
    }),
    DatabaseModule,
    CommonModule,
    AuthModule,
    AdminModule,
    NotificationsModule,
    PublicModule,
  ],
  controllers: [AppController, HealthController],
  providers: [
    AppService,
    // Every route needs a signed-in user unless marked @Public().
    { provide: APP_GUARD, useClass: SessionGuard },
    { provide: APP_FILTER, useClass: AllErrorsFilter },
  ],
})
export class AppModule {}
