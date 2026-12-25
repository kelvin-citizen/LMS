import { ConflictException, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { academicYears, terms } from '../db';
import { DatabaseService } from '../database/database.service';

import type { CurrentTerm } from '../types/common';

const TERM_LABEL = { first: 'First Term', second: 'Second Term', third: 'Third Term' } as const;

/** School-wide context most screens need, chiefly "which term are we in?". */
@Injectable()
export class SchoolService {
  constructor(private readonly database: DatabaseService) {}

  async currentTerm(): Promise<CurrentTerm> {
    const [row] = await this.database.db
      .select({
        id: terms.id,
        name: terms.name,
        academicYearId: terms.academicYearId,
        academicYear: academicYears.name,
        startsOn: terms.startsOn,
        endsOn: terms.endsOn,
      })
      .from(terms)
      .innerJoin(academicYears, eq(academicYears.id, terms.academicYearId))
      .where(eq(terms.isCurrent, true))
      .limit(1);
    if (!row) throw new ConflictException('No current term is set. Set one in Settings › Academic year.');
    return { ...row, label: TERM_LABEL[row.name] };
  }
}

export const termLabel = (name: keyof typeof TERM_LABEL) => TERM_LABEL[name];
