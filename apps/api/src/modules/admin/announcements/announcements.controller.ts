import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { RequirePermission, User } from '../../../common/auth/current-user';
import { ZodPipe } from '../../../common/zod.pipe';
import type { CreateAnnouncement, ListAnnouncements, UpdateAnnouncement } from '../../../types/announcements';
import type { CurrentUser } from '../../../types/auth';
import { createAnnouncement, listAnnouncements, updateAnnouncement } from './announcements.dto';
import { AnnouncementsService } from './announcements.service';

/** Notices shown in the staff, student and parent portals. */
@RequirePermission('messages')
@Controller('admin/announcements')
export class AnnouncementsController {
  constructor(private readonly announcements: AnnouncementsService) {}

  @Get()
  list(@Query(new ZodPipe(listAnnouncements)) q: ListAnnouncements) {
    return this.announcements.list(q);
  }

  @Post()
  create(@Body(new ZodPipe(createAnnouncement)) body: CreateAnnouncement, @User() actor: CurrentUser) {
    return this.announcements.create(body, actor);
  }

  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(updateAnnouncement)) body: UpdateAnnouncement, @User() actor: CurrentUser) {
    return this.announcements.update(id, body, actor);
  }

  @Post(':id/publish')
  publish(@Param('id', ParseUUIDPipe) id: string, @User() actor: CurrentUser) {
    return this.announcements.publish(id, actor);
  }

  @Post(':id/unpublish')
  unpublish(@Param('id', ParseUUIDPipe) id: string, @User() actor: CurrentUser) {
    return this.announcements.unpublish(id, actor);
  }

  /** Drafts only; a published notice is unpublished instead, so there is a record of it. */
  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseUUIDPipe) id: string, @User() actor: CurrentUser) {
    return this.announcements.remove(id, actor);
  }
}
