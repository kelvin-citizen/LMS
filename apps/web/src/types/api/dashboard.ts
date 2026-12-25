import type { CalendarEvent, CurrentTerm, Enquiry, EnquiryStatus, EnquiryType, Id, IsoDate, PaymentMethod, StaffRole, StudentStatus } from "./common";

export interface DashboardPayment {
  id: Id;
  receiptNo: string;
  studentId: Id;
  studentName: string;
  className: string | null;
  amountPesewas: number;
  method: PaymentMethod;
  paidOn: IsoDate;
}

/** Everything on the admin home page. */
export interface Dashboard {
  term: CurrentTerm;
  students: { total: number; girls: number; boys: number };
  staff: number;
  classes: number;
  /** The latest day with registers taken, up to today. */
  attendance: { date: IsoDate | null; registersTaken: number; marked: number; present: number; percent: number | null };
  fees: { duePesewas: number; paidPesewas: number; outstandingPesewas: number; collectionRate: number; learnersOwing: number };
  recentPayments: DashboardPayment[];
  newEnquiries: Enquiry[];
  upcomingEvents: CalendarEvent[];
  lessonPlansWaiting: number;
}

/** Top-bar search results, up to 20 of each. */
export interface SearchResults {
  q: string;
  students: { id: Id; admissionNo: string; name: string; className: string | null; status: StudentStatus }[];
  staff: { id: Id; staffNo: string; name: string; role: StaffRole }[];
  classes: { id: Id; name: string }[];
  payments: { id: Id; receiptNo: string; studentName: string; amountPesewas: number }[];
  enquiries: { id: Id; name: string; type: EnquiryType; status: EnquiryStatus }[];
}
