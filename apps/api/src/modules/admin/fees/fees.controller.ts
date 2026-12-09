import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Put, Query } from '@nestjs/common';
import { RequirePermission, User } from '../../../common/auth/current-user';
import { ZodPipe } from '../../../common/zod.pipe';
import type { CurrentUser } from '../../../types/auth';
import type { FeesTermQuery, ListBalances, ListPayments, RecordPayment, SetFeeSchedule, SetStudentFee, VoidPayment } from '../../../types/fees';
import { feesTermQuery, listBalances, listPayments, recordPayment, setFeeSchedule, setStudentFee, voidPayment } from './fees.dto';
import { FeesService } from './fees.service';

@RequirePermission('fees')
@Controller('admin')
export class FeesController {
  constructor(private readonly fees: FeesService) {}

  /** Fees page header: billed, collected, outstanding, counts by status, by class and by method. */
  @Get('fees/summary')
  summary(@Query(new ZodPipe(feesTermQuery)) q: FeesTermQuery) {
    return this.fees.summary(q);
  }

  /** Per-learner balances for the term (Fees › Balances, and the "who owes" list). */
  @Get('fees/balances')
  balances(@Query(new ZodPipe(listBalances)) f: ListBalances) {
    return this.fees.balances(f);
  }

  /** Change what one learner is billed this term (a discount or scholarship), with a note. */
  @Patch('fees/students/:studentId')
  setStudentFee(@Param('studentId', ParseUUIDPipe) studentId: string, @Body(new ZodPipe(setStudentFee)) body: SetStudentFee, @User() actor: CurrentUser) {
    return this.fees.setStudentFee(studentId, body, actor);
  }

  @Get('fees/schedule')
  schedule(@Query(new ZodPipe(feesTermQuery)) q: FeesTermQuery) {
    return this.fees.schedule(q);
  }

  /**
   * Set the term's fees per level. Learners billed the old standard amount move to the new one;
   * learners with a discount note keep their amount. Anyone not yet billed is billed now.
   */
  @Put('fees/schedule')
  setSchedule(@Body(new ZodPipe(setFeeSchedule)) body: SetFeeSchedule, @User() actor: CurrentUser) {
    return this.fees.setSchedule(body, actor);
  }

  @Get('payments')
  payments(@Query(new ZodPipe(listPayments)) f: ListPayments) {
    return this.fees.payments(f);
  }

  /** Record a payment. Receipt numbers come from a sequence: RCT-<yy>-<n>. */
  @Post('payments')
  record(@Body(new ZodPipe(recordPayment)) body: RecordPayment, @User() actor: CurrentUser) {
    return this.fees.record(body, actor);
  }

  /** Receipt: the payment, learner, school details and the balance after it. */
  @Get('payments/:id')
  receipt(@Param('id', ParseUUIDPipe) id: string) {
    return this.fees.receipt(id);
  }

  /** Void a payment (never deleted). Administrators only, with a reason. */
  @Post('payments/:id/void')
  void(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(voidPayment)) body: VoidPayment, @User() actor: CurrentUser) {
    return this.fees.void(id, body, actor);
  }
}
