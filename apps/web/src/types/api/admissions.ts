import type { Enquiry, EnquiryStatus, EnquiryType, Id, IsoDateTime } from "./common";

export interface EnquiryFilters {
  type?: EnquiryType;
  /** Default "open" (everything except closed). */
  status?: EnquiryStatus | "open" | "all";
  q?: string;
}

export interface EnquiryRow extends Enquiry {
  assignedName: string | null;
  /** Number of notes. */
  notes: number;
}

export interface EnquiryList {
  /** Count per status, e.g. { new: 3, contacted: 2 }. */
  counts: Partial<Record<EnquiryStatus, number>>;
  items: EnquiryRow[];
}

export interface EnquiryNote {
  id: Id;
  body: string;
  createdAt: IsoDateTime;
  author: string | null;
}

export interface EnquiryDetail extends Enquiry {
  notes: EnquiryNote[];
}

export interface UpdateEnquiryInput {
  status?: EnquiryStatus;
  /** Staff id, or null to unassign. */
  assignedTo?: Id | null;
}
