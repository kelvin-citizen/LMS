import { Controller, Get, Query } from '@nestjs/common';
import { AdminPortal } from '../../../common/auth/current-user';
import { ZodPipe } from '../../../common/zod.pipe';
import type { SearchQuery } from '../../../types/dashboard';
import { searchQuery } from './dashboard.dto';
import { DashboardService } from './dashboard.service';

@AdminPortal()
@Controller('admin')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  /** Everything on the admin home page in one call. */
  @Get('dashboard')
  get() {
    return this.dashboard.dashboard();
  }

  /** Top-bar search across learners, staff, classes, receipts and enquiries (max 20 each). */
  @Get('search')
  search(@Query(new ZodPipe(searchQuery)) q: SearchQuery) {
    return this.dashboard.search(q);
  }
}
