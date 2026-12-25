import type { IconName } from "@/types/home";

// Shapes used by the admin portal UI. They describe what the screens show; the API will
// define the real records once it exists.

export interface AdminNavItem {
  label: string;
  href: string;
  icon: IconName;
  /** Small count shown beside the link, e.g. new enquiries. */
  badge?: number;
}

export interface AdminNavGroup {
  title: string;
  items: AdminNavItem[];
}

export type Gender = "Male" | "Female";
export type StudentStatus = "Active" | "Withdrawn" | "Graduated";
export type FeeStatus = "Paid" | "Part paid" | "Owing";

export interface Student {
  id: string;
  firstName: string;
  lastName: string;
  gender: Gender;
  dateOfBirth: string;
  classId: string;
  guardian: string;
  guardianPhone: string;
  admittedOn: string;
  status: StudentStatus;
  feeStatus: FeeStatus;
  /** Attendance this term, 0–100. */
  attendance: number;
}

export type StaffRole = "Head Teacher" | "Teacher" | "Administrator" | "Accountant" | "Support";

export interface StaffMember {
  id: string;
  name: string;
  role: StaffRole;
  email: string;
  phone: string;
  /** Classes this person is the class teacher for. */
  classIds: string[];
  subjects: string[];
  joinedOn: string;
  active: boolean;
}

export type Level = "Crèche & Nursery" | "Kindergarten" | "Primary" | "JHS";

export interface SchoolClass {
  id: string;
  name: string;
  level: Level;
  teacherId: string;
  room: string;
  capacity: number;
}

export type EnquiryType = "Admission" | "School visit" | "Digital skills";
export type EnquiryStatus = "New" | "Contacted" | "Visit booked" | "Offered" | "Closed";

export interface Enquiry {
  id: string;
  type: EnquiryType;
  name: string;
  email?: string;
  phone?: string;
  /** Level, visit time or course, depending on the type. */
  detail: string;
  message?: string;
  receivedAt: string;
  status: EnquiryStatus;
}

export type AttendanceMark = "present" | "absent" | "late" | "excused";

export interface Subject {
  id: string;
  name: string;
}

export interface ResultRow {
  studentId: string;
  /** Class score out of 30 (continuous assessment). */
  classScore: number;
  /** Exam score out of 70. */
  examScore: number;
}

export interface Payment {
  id: string;
  studentId: string;
  amount: number;
  method: "Cash" | "Mobile money" | "Bank transfer";
  reference: string;
  paidOn: string;
}

export type Audience = "Everyone" | "Parents" | "Staff" | "JHS";

export interface Announcement {
  id: string;
  title: string;
  body: string;
  audience: Audience;
  author: string;
  publishedAt?: string;
  pinned?: boolean;
}

export interface CalendarEvent {
  date: string;
  title: string;
  kind: "Academic" | "Event" | "Holiday" | "Meeting";
}

// Website news (public /news page and the home page), separate from internal announcements.
export type NewsCategory = "School news" | "Events" | "Achievements" | "Digital Skills";
export type NewsStatus = "Draft" | "Scheduled" | "Published";

export interface NewsPost {
  id: string;
  title: string;
  slug: string;
  category: NewsCategory;
  /** One or two sentences shown on cards and in search results. */
  excerpt: string;
  body: string;
  /** Path to a photo in public/media. */
  cover?: string;
  status: NewsStatus;
  /** Publish time for Published and Scheduled posts. */
  publishAt?: string;
  author: string;
  /** Shown in the News section on the website home page. */
  featured?: boolean;
  updatedAt: string;
}

/** Events listed under "Term events" on the public News page. */
export interface TermEvent {
  id: string;
  date: string;
  title: string;
  description: string;
}

// Staff portal
export interface TimetableSlot {
  day: "Mon" | "Tue" | "Wed" | "Thu" | "Fri";
  period: number;
  classId: string;
  subjectId: string;
}

export type LessonNoteStatus = "Draft" | "Submitted" | "Approved" | "Returned";

export interface LessonNote {
  id: string;
  /** Who wrote it. The staff portal's own plans leave this out (the signed-in teacher). */
  teacherId?: string;
  week: number;
  classId: string;
  subjectId: string;
  topic: string;
  objectives: string;
  activities: string;
  resources: string;
  assessment: string;
  status: LessonNoteStatus;
  /** Head teacher's comment when approved or returned. */
  feedback?: string;
  updatedAt: string;
}

// Assignments, tests and weekly notes (staff and student portals)
export type AssessmentKind = "Assignment" | "Test";
export type AssessmentStatus = "Draft" | "Scheduled" | "Open" | "Closed";

export interface Question {
  id: string;
  type: "multiple-choice" | "short-answer";
  prompt: string;
  /** Multiple choice only. */
  options?: string[];
  /** Index of the correct option, for auto-marking multiple choice. */
  answer?: number;
  marks: number;
}

export interface Assessment {
  id: string;
  kind: AssessmentKind;
  title: string;
  classId: string;
  subjectId: string;
  teacherId: string;
  instructions: string;
  /** Submissions are accepted from opensAt until closesAt. */
  opensAt: string;
  closesAt: string;
  /** False while the teacher is still preparing it. */
  published: boolean;
  /** Tests: minutes each learner has once they start. */
  durationMinutes?: number;
  /** Assignments: accept work after the deadline, marked late. */
  allowLate?: boolean;
  totalMarks: number;
  questions: Question[];
  attachments: { name: string; size: string }[];
}

export type SubmissionState = "Not started" | "In progress" | "Submitted" | "Late" | "Missed";

export interface Submission {
  assessmentId: string;
  studentId: string;
  state: SubmissionState;
  submittedAt?: string;
  score?: number;
  feedback?: string;
  /** Marks have been released to the learner. */
  returned?: boolean;
}

export interface WeeklyNote {
  id: string;
  week: number;
  classId: string;
  subjectId: string;
  teacherId: string;
  title: string;
  summary: string;
  sections: { heading: string; body: string }[];
  keyWords: string[];
  attachments: { name: string; size: string }[];
  published: boolean;
  updatedAt: string;
}

// Admin: messages to families and staff (SMS / email), and portal notifications
export type MessageChannel = "SMS" | "Email";

export interface SentMessage {
  id: string;
  channel: MessageChannel;
  /** Human description of who received it, e.g. "Parents · JHS 3". */
  audience: string;
  recipients: number;
  subject?: string;
  body: string;
  sentAt: string;
  sentBy: string;
  /** Delivered count; SMS only. */
  delivered?: number;
}

export interface PortalNotification {
  id: string;
  title: string;
  detail: string;
  href: string;
  /** ISO time. */
  at: string;
  unread?: boolean;
}
