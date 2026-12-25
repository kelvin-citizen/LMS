import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { RequirePermission, User } from '../../../common/auth/current-user';
import { ZodPipe } from '../../../common/zod.pipe';
import type { CurrentUser } from '../../../types/auth';
import type { ListMessages, PreviewMessage, SendMessage } from '../../../types/messages';
import { listMessages, previewMessage, sendMessage } from './messages.dto';
import { MessagesService } from './messages.service';

@RequirePermission('messages')
@Controller('admin/messages')
export class MessagesController {
  constructor(private readonly messages: MessagesService) {}

  @Get()
  list(@Query(new ZodPipe(listMessages)) f: ListMessages) {
    return this.messages.list(f);
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) messageId: string) {
    return this.messages.get(messageId);
  }

  /** Before sending: how many people it reaches, how many have no number/email, and SMS parts. */
  @Post('preview')
  preview(@Body(new ZodPipe(previewMessage)) body: PreviewMessage) {
    return this.messages.preview(body);
  }

  /** Save the message and its recipients, then deliver in the background. */
  @Post()
  send(@Body(new ZodPipe(sendMessage)) body: SendMessage, @User() actor: CurrentUser) {
    return this.messages.send(body, actor);
  }
}
