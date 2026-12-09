import { ArgumentsHost, Catch, HttpException, HttpStatus, Logger, type ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';
import { isConnectionError } from '../db/client';

/** Postgres error codes we turn into friendly HTTP errors instead of a 500. */
const PG: Record<string, { status: number; message: string }> = {
  '23505': { status: HttpStatus.CONFLICT, message: 'That already exists.' },
  '23503': { status: HttpStatus.CONFLICT, message: 'This record is linked to something that does not exist or is still in use.' },
  '23514': { status: HttpStatus.BAD_REQUEST, message: 'A value is outside what is allowed.' },
  '23502': { status: HttpStatus.BAD_REQUEST, message: 'A required value is missing.' },
  '22P02': { status: HttpStatus.BAD_REQUEST, message: 'A value has the wrong format.' },
};

/** Messages for specific constraints, where the generic one would not help the person. */
const CONSTRAINTS: Record<string, string> = {
  timetable_teacher_clash: 'That teacher is already teaching another class in that period.',
  timetable_slot: 'That period already has a lesson.',
  students_admission_no_unique: 'That admission number is already in use.',
  staff_email_unique: 'Another staff member already uses that email.',
  users_email_unique: 'An account already uses that email.',
  users_phone_unique: 'An account already uses that phone number.',
  classes_name_unique: 'A class with that name already exists.',
  classes_code_unique: 'A class with that code already exists.',
  news_posts_slug_unique: 'Another post already uses that web address (slug).',
  lesson_plans_one_per_week: 'There is already a plan for that class, subject and week.',
  academic_years_name_unique: 'That academic year already exists.',
  terms_year_name: 'That term already exists for the year.',
  payments_receipt_no_unique: 'That receipt number is already in use.',
};

function pgError(err: unknown): { code: string; constraint?: string; detail?: string } | null {
  // Drizzle wraps driver errors; the pg error is on .cause.
  for (let e: any = err, depth = 0; e && depth < 3; e = e.cause, depth++) {
    if (typeof e.code === 'string' && /^[0-9A-Z]{5}$/.test(e.code)) return e;
  }
  return null;
}

@Catch()
export class AllErrorsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Errors');

  catch(err: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    if (err instanceof HttpException) {
      const body = err.getResponse();
      res.status(err.getStatus()).json(typeof body === 'string' ? { statusCode: err.getStatus(), message: body } : body);
      return;
    }
    const pg = pgError(err);
    if (pg && PG[pg.code]) {
      const { status, message } = PG[pg.code];
      res.status(status).json({ statusCode: status, message: (pg.constraint && CONSTRAINTS[pg.constraint]) || message, constraint: pg.constraint });
      return;
    }
    // Drizzle's "Failed query: …" hides the driver's error on .cause: log the whole chain.
    this.logger.error(describe(err));
    if (isConnectionError(err)) {
      res.status(503).json({ statusCode: 503, message: 'The school system is busy waking up. Please try again in a moment.' });
      return;
    }
    res.status(500).json({ statusCode: 500, message: 'Something went wrong. Please try again.' });
  }
}

/** The error's stack plus each underlying cause's message (e.g. the database driver's). */
function describe(err: unknown): string {
  const lines = [err instanceof Error ? (err.stack ?? err.message) : String(err)];
  for (let e = (err as { cause?: unknown })?.cause, depth = 0; e && depth < 4; e = (e as { cause?: unknown }).cause, depth++) {
    const { message, code } = e as { message?: string; code?: string };
    lines.push(`  caused by: ${code ? `[${code}] ` : ''}${message ?? String(e)}`);
  }
  return lines.join('\n');
}
