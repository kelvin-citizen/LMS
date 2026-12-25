/**
 * Types shared across the API services. They mirror apps/api (src/db/schema.ts and the controllers).
 * Dates arrive as ISO strings: IsoDate = "2026-12-07", IsoDateTime = "2026-12-07T09:30:00.000Z".
 * Money is always in pesewas (see money.ts).
 */
export type Id = string;
export type IsoDate = string;
export type IsoDateTime = string;

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
export interface PageQuery {
  page?: number;
  pageSize?: number;
}
/** Plain confirmation body, e.g. { message: "A link has been sent to …" }. */
export interface MessageResponse {
  message: string;
}

// ---- Enums (same values as the Postgres enums) ----
export type Role = "admin" | "head_teacher" | "teacher" | "accountant" | "support" | "parent" | "student";
export type StaffRole = "admin" | "head_teacher" | "teacher" | "accountant" | "support";
export type EditableRole = "head_teacher" | "teacher" | "accountant" | "support";
export type Permission = "students" | "staff" | "attendance" | "results" | "lesson_plan_approval" | "fees" | "messages" | "news" | "settings";
export type AccountStatus = "invited" | "active" | "paused";
export type SchoolLevel = "creche_nursery" | "kindergarten" | "primary" | "jhs";
export type TermName = "first" | "second" | "third";
export type Gender = "female" | "male";
export type StudentStatus = "active" | "withdrawn" | "graduated";
export type Weekday = "mon" | "tue" | "wed" | "thu" | "fri";
export type EnquiryType = "admission" | "school_visit" | "digital_skills";
export type EnquiryStatus = "new" | "contacted" | "visit_booked" | "offered" | "closed";
export type AttendanceMark = "present" | "absent" | "late" | "excused";
export type PaymentMethod = "cash" | "mobile_money" | "bank_transfer";
export type FeeStatus = "paid" | "part_paid" | "owing";
export type Audience = "everyone" | "parents" | "staff" | "jhs";
export type MessageChannel = "sms" | "email";
export type DeliveryStatus = "queued" | "sent" | "delivered" | "failed";
export type NewsCategory = "school_news" | "events" | "achievements" | "digital_skills";
export type NewsStatus = "draft" | "scheduled" | "published";
export type CalendarKind = "academic" | "event" | "holiday" | "meeting";
export type LessonPlanStatus = "draft" | "submitted" | "approved" | "returned";

// ---- Records (rows as the API returns them) ----
export interface CurrentTerm {
  id: Id;
  name: TermName;
  label: string; // "First Term"
  academicYearId: Id;
  academicYear: string; // "2026/2027"
  startsOn: IsoDate | null;
  endsOn: IsoDate | null;
}

export interface Term {
  id: Id;
  academicYearId: Id;
  name: TermName;
  startsOn: IsoDate | null;
  endsOn: IsoDate | null;
  isCurrent: boolean;
  createdAt: IsoDateTime;
}

export interface AcademicYear {
  id: Id;
  name: string; // "2026/2027"
  startsOn: IsoDate;
  endsOn: IsoDate;
  isCurrent: boolean;
  createdAt: IsoDateTime;
}

export interface SchoolSettings {
  id: number;
  schoolName: string;
  motto: string | null;
  officePhone: string | null;
  officeEmail: string | null;
  address: string | null;
  reportCardFooter: string | null;
  notifyNewEnquiry: boolean;
  notifyAbsenceSms: boolean;
  notifyFeeReminders: boolean;
  notifyResultsReady: boolean;
  updatedAt: IsoDateTime;
}

export interface Subject {
  id: Id;
  code: string;
  name: string;
  sortOrder: number;
}

export interface Period {
  period: number;
  startsAt: string; // "08:00:00"
  endsAt: string;
  breakAfter: string | null;
  breakEnds: string | null;
}

export interface GradeBand {
  grade: number;
  minTotal: number;
  remark: string;
}

export interface ClassRecord {
  id: Id;
  code: string;
  name: string;
  level: SchoolLevel;
  room: string;
  capacity: number;
  classTeacherId: Id | null;
  sortOrder: number;
  archivedAt: IsoDateTime | null;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export interface Student {
  id: Id;
  userId: Id | null;
  admissionNo: string;
  firstName: string;
  lastName: string;
  gender: Gender;
  dateOfBirth: IsoDate;
  classId: Id | null;
  status: StudentStatus;
  statusNote: string | null;
  admittedOn: IsoDate;
  leftOn: IsoDate | null;
  medicalNotes: string | null;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export interface Guardian {
  id: Id;
  userId: Id | null;
  title: string | null;
  fullName: string;
  phone: string;
  email: string | null;
  secondContact: string | null;
  address: string | null;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export interface StaffMember {
  id: Id;
  userId: Id | null;
  staffNo: string;
  title: string | null;
  fullName: string;
  role: StaffRole;
  email: string;
  phone: string;
  specialisms: string[];
  joinedOn: IsoDate;
  active: boolean;
  pausedReason: string | null;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export interface Payment {
  id: Id;
  receiptNo: string;
  studentId: Id;
  termId: Id;
  amountPesewas: number;
  method: PaymentMethod;
  transactionRef: string | null;
  paidOn: IsoDate;
  recordedBy: Id | null;
  voidedAt: IsoDateTime | null;
  voidReason: string | null;
  createdAt: IsoDateTime;
}

export interface FeeBalance {
  studentId: Id;
  termId: Id;
  duePesewas: number;
  paidPesewas: number;
  balancePesewas: number;
  feeStatus: FeeStatus;
}

export interface TermAttendance {
  studentId: Id;
  termId: Id;
  daysMarked: number;
  daysPresent: number;
  percent: number | null;
}

export interface Enquiry {
  id: Id;
  type: EnquiryType;
  name: string;
  email: string | null;
  phone: string | null;
  detail: string;
  message: string | null;
  status: EnquiryStatus;
  assignedTo: Id | null;
  studentId: Id | null;
  receivedAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export interface CalendarEvent {
  id: Id;
  termId: Id | null;
  date: IsoDate;
  endDate: IsoDate | null;
  title: string;
  description: string | null;
  kind: CalendarKind;
  isPublic: boolean;
  createdAt: IsoDateTime;
}

export interface NewsPost {
  id: Id;
  title: string;
  slug: string;
  category: NewsCategory;
  excerpt: string;
  body: string;
  coverFileId: Id | null;
  coverPath: string | null;
  status: NewsStatus;
  publishAt: IsoDateTime | null;
  featured: boolean;
  authorId: Id | null;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export interface Announcement {
  id: Id;
  title: string;
  body: string;
  audience: Audience;
  pinned: boolean;
  authorId: Id | null;
  publishedAt: IsoDateTime | null;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export interface LessonPlan {
  id: Id;
  teacherId: Id;
  classId: Id;
  subjectId: Id;
  termId: Id;
  week: number;
  topic: string;
  objectives: string;
  activities: string;
  resources: string;
  assessment: string;
  status: LessonPlanStatus;
  feedback: string | null;
  submittedAt: IsoDateTime | null;
  reviewedBy: Id | null;
  reviewedAt: IsoDateTime | null;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export interface Notification {
  id: Id;
  userId: Id;
  title: string;
  detail: string | null;
  href: string;
  createdAt: IsoDateTime;
  readAt: IsoDateTime | null;
}
