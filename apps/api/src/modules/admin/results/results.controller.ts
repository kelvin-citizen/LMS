import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Put, Query } from '@nestjs/common';
import { RequirePermission, User } from '../../../common/auth/current-user';
import { ZodPipe } from '../../../common/zod.pipe';
import type { CurrentUser } from '../../../types/auth';
import type { ReleaseReportCards, ReportCardQuery, ResultsSheetQuery, SaveReportCardRemarks, SaveResults } from '../../../types/results';
import { releaseReportCards, reportCardQuery, resultsSheetQuery, saveReportCardRemarks, saveResults } from './results.dto';
import { ResultsService } from './results.service';

/** Results entry (class score /30 + exam /70), positions, and report cards. */
@RequirePermission('results')
@Controller('admin')
export class ResultsController {
  constructor(private readonly results: ResultsService) {}

  /** Score sheet for one class and subject. Grade and position appear once both scores are in. */
  @Get('results')
  sheet(@Query(new ZodPipe(resultsSheetQuery)) q: ResultsSheetQuery) {
    return this.results.sheet(q);
  }

  /** Save the sheet. Blank scores are allowed (still being marked). */
  @Put('results')
  save(@Body(new ZodPipe(saveResults)) body: SaveResults, @User() actor: CurrentUser) {
    return this.results.save(body, actor);
  }

  /** Everything printed on one learner's report card. */
  @Get('students/:id/report-card')
  reportCard(@Param('id', ParseUUIDPipe) studentId: string, @Query(new ZodPipe(reportCardQuery)) q: ReportCardQuery) {
    return this.results.reportCard(studentId, q);
  }

  @Patch('report-cards/:studentId')
  remarks(@Param('studentId', ParseUUIDPipe) studentId: string, @Body(new ZodPipe(saveReportCardRemarks)) body: SaveReportCardRemarks, @User() actor: CurrentUser) {
    return this.results.remarks(studentId, body, actor);
  }

  /** Release report cards for a class: learners and parents can now see them; results lock. */
  @Post('report-cards/release')
  release(@Body(new ZodPipe(releaseReportCards)) body: ReleaseReportCards, @User() actor: CurrentUser) {
    return this.results.release(body, actor);
  }
}
