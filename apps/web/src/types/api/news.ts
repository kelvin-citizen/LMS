import type { CalendarKind, Id, IsoDate, IsoDateTime, NewsCategory, NewsStatus } from "./common";

export interface NewsFilters {
  status?: NewsStatus;
  category?: NewsCategory;
  q?: string;
}

export interface NewsRow {
  id: Id;
  title: string;
  slug: string;
  category: NewsCategory;
  excerpt: string;
  coverPath: string | null;
  status: NewsStatus;
  publishAt: IsoDateTime | null;
  featured: boolean;
  updatedAt: IsoDateTime;
  author: string | null;
}

export interface CreateNewsInput {
  title: string;
  /** Made from the title when left out. Lowercase letters, numbers and dashes. */
  slug?: string;
  category: NewsCategory;
  excerpt: string;
  body: string;
  coverFileId?: Id | null;
  coverPath?: string | null;
  /** Default "draft". "scheduled" needs publishAt. */
  status?: NewsStatus;
  publishAt?: IsoDateTime | null;
  featured?: boolean;
}

export type UpdateNewsInput = Partial<CreateNewsInput>;

export interface CalendarFilters {
  from?: IsoDate;
  to?: IsoDate;
  kind?: CalendarKind;
}

export interface CreateEventInput {
  date: IsoDate;
  endDate?: IsoDate | null;
  title: string;
  description?: string | null;
  /** Default "event". */
  kind?: CalendarKind;
  /** Shown on the public website. Default false. */
  isPublic?: boolean;
  termId?: Id | null;
}

export type UpdateEventInput = Partial<CreateEventInput>;
