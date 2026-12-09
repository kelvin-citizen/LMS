import { Controller, Get, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { User } from '../../common/auth/current-user';
import type { CurrentUser } from '../../types/auth';
import { NotificationsService } from './notifications.service';

/** The bell, in every portal: the signed-in user's own notifications. */
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  list(@User() user: CurrentUser) {
    return this.notifications.list(user);
  }

  @Post(':id/read')
  @HttpCode(204)
  read(@Param('id', ParseUUIDPipe) id: string, @User() user: CurrentUser) {
    return this.notifications.markRead(id, user);
  }

  @Post('read-all')
  @HttpCode(204)
  readAll(@User() user: CurrentUser) {
    return this.notifications.markAllRead(user);
  }
}
