import { Public } from '../common/auth/current-user';
import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Public()
@Controller('health')
export class HealthController {
  constructor(private readonly database: DatabaseService) {}

  /** GET /health: is the API up, and can it reach the database? */
  @Get()
  async check() {
    if (!this.database.configured) {
      return { status: 'ok', database: 'not configured' };
    }
    try {
      const latencyMs = await this.database.ping();
      return { status: 'ok', database: 'up', latencyMs };
    } catch (err) {
      throw new ServiceUnavailableException({
        status: 'error',
        database: 'down',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }
}
