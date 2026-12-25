import type { FeeBalance, FeeStatus, Id, IsoDate, IsoDateTime, PageQuery, PaymentMethod, SchoolLevel, SchoolSettings, TermName } from "./common";

/** A payment row as lists show it (with the learner and class). */
export interface PaymentRow {
  id: Id;
  receiptNo: string;
  studentId: Id;
  admissionNo: string;
  studentName: string;
  className: string | null;
  amountPesewas: number;
  method: PaymentMethod;
  transactionRef: string | null;
  paidOn: IsoDate;
  recordedBy: string | null;
  voidedAt: IsoDateTime | null;
  voidReason: string | null;
  createdAt: IsoDateTime;
}

export interface FeesSummary {
  termId: Id;
  duePesewas: number;
  paidPesewas: number;
  outstandingPesewas: number;
  /** Percent collected, 0–100. */
  collectionRate: number;
  learners: { total: number; paid: number; partPaid: number; owing: number };
  byClass: { classId: Id; name: string; duePesewas: number; paidPesewas: number; outstandingPesewas: number; owing: number }[];
  byMethod: { method: PaymentMethod; total: number; n: number }[];
  recentPayments: PaymentRow[];
}

export interface BalanceFilters {
  termId?: Id;
  classId?: Id;
  feeStatus?: FeeStatus;
  q?: string;
}

export interface BalanceRow {
  studentId: Id;
  admissionNo: string;
  firstName: string;
  lastName: string;
  classId: Id | null;
  className: string | null;
  duePesewas: number;
  paidPesewas: number;
  balancePesewas: number;
  feeStatus: FeeStatus;
  discountNote: string | null;
}

export interface StudentFeeInput {
  termId?: Id;
  /** This learner's fee for the term, in pesewas (e.g. after a discount). */
  amountPesewas: number;
  discountNote?: string | null;
}

export interface StudentTermFee {
  studentId: Id;
  termId: Id;
  amountPesewas: number;
  discountNote: string | null;
}

export interface FeeSchedule {
  termId: Id;
  amounts: { termId: Id; level: SchoolLevel; amountPesewas: number; updatedAt: IsoDateTime }[];
}

export interface FeeScheduleInput {
  termId?: Id;
  amounts: { level: SchoolLevel; amountPesewas: number }[];
}

export interface PaymentFilters extends PageQuery {
  termId?: Id;
  classId?: Id;
  studentId?: Id;
  method?: PaymentMethod;
  includeVoided?: boolean;
  /** Receipt number, reference or learner. */
  q?: string;
}

export interface RecordPaymentInput {
  studentId: Id;
  termId?: Id;
  /** In pesewas: GHS 1,250.50 → 125050 (use cedisToPesewas). */
  amountPesewas: number;
  method: PaymentMethod;
  /** Required for mobile money and bank transfer. */
  transactionRef?: string | null;
  paidOn?: IsoDate;
}

/** Everything printed on a receipt. */
export interface Receipt extends PaymentRow {
  term: { id: Id; name: TermName; academicYear: string };
  school: SchoolSettings;
  balance: FeeBalance | null;
}
