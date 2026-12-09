import type { schoolLevel } from '../db/schema';

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface CurrentTerm {
  id: string;
  name: 'first' | 'second' | 'third';
  label: string; // "First Term"
  academicYearId: string;
  academicYear: string; // "2026/2027"
  startsOn: string | null;
  endsOn: string | null;
}

/** A class's level: the school_level enum. */
export type SchoolLevel = (typeof schoolLevel.enumValues)[number];
