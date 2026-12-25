import { Injectable, Logger, OnApplicationShutdown } from '@nestjs/common';
import { createDb } from '../db';
import { sql } from 'drizzle-orm';
import type { Database } from '../types/database';

/**
 * Holds the Drizzle connection to Neon. Inject it and use `this.database.db` in services:
 *
 *   constructor(private readonly database: DatabaseService) {}
 *   this.database.db.select().from(students)…
 *
 * DATABASE_URL is Neon's pooled connection string (apps/api/.env). Without it the API still starts,
 * so the web app can be developed on sample data, but any query throws a clear error.
 */
@Injectable()
export class DatabaseService implements OnApplicationShutdown {
  private readonly logger = new Logger(DatabaseService.name);
  private readonly handle = process.env.DATABASE_URL ? createDb(process.env.DATABASE_URL) : null;

  constructor() {
    if (!this.handle) this.logger.warn('DATABASE_URL is not set: database calls will fail until it is (see apps/api/.env.example).');
  }

  get configured(): boolean {
    return this.handle !== null;
  }

  get db(): Database {
    if (!this.handle) throw new Error('DATABASE_URL is not set (see apps/api/.env.example)');
    return this.handle.db;
  }

  /** Round trip to the database, in milliseconds. */
  async ping(): Promise<number> {
    const started = performance.now();
    await this.db.execute(sql`select 1`);
    return Math.round(performance.now() - started);
  }

  async onApplicationShutdown() {
    await this.handle?.pool.end();
  }
}
