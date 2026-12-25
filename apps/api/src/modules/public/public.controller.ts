import { Body, Controller, Get, HttpCode, Param, Post, Query, Req } from '@nestjs/common';
import type { Request } from 'express';
import { Public } from '../../common/auth/current-user';
import { ZodPipe } from '../../common/zod.pipe';
import type { CreateEnquiry, PublicEventsQuery, PublicNewsQuery } from '../../types/public';
import { createEnquiry, publicEventsQuery, publicNewsQuery } from './public.dto';
import { PublicService } from './public.service';

/** What the public website reads and posts without signing in. */
@Public()
@Controller('public')
export class PublicController {
  constructor(private readonly site: PublicService) {}

  @Get('school')
  school() {
    return this.site.school();
  }

  /** Published posts, plus scheduled posts whose time has come. */
  @Get('news')
  news(@Query(new ZodPipe(publicNewsQuery)) q: PublicNewsQuery) {
    return this.site.news(q);
  }

  @Get('news/:slug')
  post(@Param('slug') slug: string) {
    return this.site.post(slug);
  }

  @Get('events')
  events(@Query(new ZodPipe(publicEventsQuery)) q: PublicEventsQuery) {
    return this.site.events(q);
  }

  /** Website enquiry forms: admission, school visit, Digital Skills. */
  @Post('enquiries')
  @HttpCode(202)
  enquire(@Body(new ZodPipe(createEnquiry)) body: CreateEnquiry, @Req() req: Request) {
    return this.site.enquire(body, req.ip);
  }
}
