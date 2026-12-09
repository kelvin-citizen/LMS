import { Controller, Get } from '@nestjs/common';
import { AdminPortal } from '../../../common/auth/current-user';
import { ReferenceService } from './reference.service';

/** Small lists for dropdowns and labels across the admin portal, in one call. */
@AdminPortal()
@Controller('admin/reference')
export class ReferenceController {
  constructor(private readonly reference: ReferenceService) {}

  @Get()
  all() {
    return this.reference.all();
  }
}
