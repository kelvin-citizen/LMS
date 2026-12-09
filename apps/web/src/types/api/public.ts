import type { CalendarKind, EnquiryType, IsoDate, IsoDateTime, NewsCategory } from "./common";

export interface PublicSchool {
  schoolName: string;
  motto: string | null;
  officePhone: string | null;
  officeEmail: string | null;
  address: string | null;
}

export interface PublicNewsItem {
  title: string;
  slug: string;
  category: NewsCategory;
  excerpt: string;
  coverPath: string | null;
  publishAt: IsoDateTime | null;
  featured: boolean;
}

export interface PublicNewsPost {
  title: string;
  slug: string;
  category: NewsCategory;
  excerpt: string;
  body: string;
  coverPath: string | null;
  publishAt: IsoDateTime | null;
  author: string | null;
}

export interface PublicEvent {
  date: IsoDate;
  endDate: IsoDate | null;
  title: string;
  description: string | null;
  kind: CalendarKind;
}

export interface EnquiryInput {
  type: EnquiryType;
  name: string;
  /** Give an email or a phone number (or both). */
  email?: string | null;
  phone?: string | null;
  /** e.g. the class asked about, or the preferred visit date. */
  detail: string;
  message?: string | null;
  /** The hidden anti-spam field. Always pass the form's value through unchanged (people leave it empty). */
  website?: string;
}
