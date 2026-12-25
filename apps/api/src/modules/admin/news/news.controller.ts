import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { RequirePermission, User } from '../../../common/auth/current-user';
import { ZodPipe } from '../../../common/zod.pipe';
import type { CurrentUser } from '../../../types/auth';
import type { CreateCalendarEvent, CreateNewsPost, ListCalendarEvents, ListNewsPosts, UpdateCalendarEvent, UpdateNewsPost } from '../../../types/news';
import { createCalendarEvent, createNewsPost, listCalendarEvents, listNewsPosts, updateCalendarEvent, updateNewsPost } from './news.dto';
import { NewsService } from './news.service';

/** Website news posts and the term calendar. */
@RequirePermission('news')
@Controller('admin')
export class NewsController {
  constructor(private readonly news: NewsService) {}

  @Get('news')
  list(@Query(new ZodPipe(listNewsPosts)) f: ListNewsPosts) {
    return this.news.list(f);
  }

  @Get('news/:id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.news.get(id);
  }

  @Post('news')
  create(@Body(new ZodPipe(createNewsPost)) body: CreateNewsPost, @User() actor: CurrentUser) {
    return this.news.create(body, actor);
  }

  @Patch('news/:id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(updateNewsPost)) body: UpdateNewsPost, @User() actor: CurrentUser) {
    return this.news.update(id, body, actor);
  }

  @Delete('news/:id')
  @HttpCode(204)
  remove(@Param('id', ParseUUIDPipe) id: string, @User() actor: CurrentUser) {
    return this.news.remove(id, actor);
  }

  @Get('calendar-events')
  events(@Query(new ZodPipe(listCalendarEvents)) f: ListCalendarEvents) {
    return this.news.events(f);
  }

  @Post('calendar-events')
  createEvent(@Body(new ZodPipe(createCalendarEvent)) body: CreateCalendarEvent, @User() actor: CurrentUser) {
    return this.news.createEvent(body, actor);
  }

  @Patch('calendar-events/:id')
  updateEvent(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(updateCalendarEvent)) body: UpdateCalendarEvent, @User() actor: CurrentUser) {
    return this.news.updateEvent(id, body, actor);
  }

  @Delete('calendar-events/:id')
  @HttpCode(204)
  removeEvent(@Param('id', ParseUUIDPipe) id: string, @User() actor: CurrentUser) {
    return this.news.removeEvent(id, actor);
  }
}
