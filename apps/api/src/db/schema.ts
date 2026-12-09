/**
 * Database schema for the LMS (Neon Postgres). This file is the source of truth:
 * `pnpm --filter api db:generate` turns changes here into SQL migrations in apps/api/drizzle.
 * docs/database/schema.sql is the readable reference copy of the same design.
 *
 * Money is integer pesewas (GH₵ 1 = 100). Calendar dates are strings ("2026-12-07") so they never
 * shift with time zones; moments in time are timestamptz.
 */
import { sql } from "drizzle-orm";
import type { NoteSection } from "../types/lesson-plans";
import type { AudienceFilter } from "../types/messages";
import {
  bigint,
  boolean,
  check,
  customType,
  date,
  index,
  inet,
  integer,
  jsonb,
  pgEnum,
  pgSequence,
  pgTable,
  primaryKey,
  smallint,
  text,
  time,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

// citext (case-insensitive text) for emails. Needs `create extension citext` (first migration).
const citext = customType<{ data: string }>({ dataType: () => "citext" });

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());
const ts = (name: string) => timestamp(name, { withTimezone: true });
const day = (name: string) => date(name, { mode: "string" });

// ---------------------------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------------------------
export const userRole = pgEnum("user_role", ["admin", "head_teacher", "teacher", "accountant", "support", "parent", "student"]);
export const accountStatus = pgEnum("account_status", ["invited", "active", "paused"]);
export const schoolLevel = pgEnum("school_level", ["creche_nursery", "kindergarten", "primary", "jhs"]);
export const termName = pgEnum("term_name", ["first", "second", "third"]);
export const gender = pgEnum("gender", ["female", "male"]);
export const studentStatus = pgEnum("student_status", ["active", "withdrawn", "graduated"]);
export const weekday = pgEnum("weekday", ["mon", "tue", "wed", "thu", "fri"]);
export const enquiryType = pgEnum("enquiry_type", ["admission", "school_visit", "digital_skills"]);
export const enquiryStatus = pgEnum("enquiry_status", ["new", "contacted", "visit_booked", "offered", "closed"]);
export const attendanceMark = pgEnum("attendance_mark", ["present", "absent", "late", "excused"]);
export const paymentMethod = pgEnum("payment_method", ["cash", "mobile_money", "bank_transfer"]);
export const audience = pgEnum("audience", ["everyone", "parents", "staff", "jhs"]);
export const messageChannel = pgEnum("message_channel", ["sms", "email"]);
export const deliveryStatus = pgEnum("delivery_status", ["queued", "sent", "delivered", "failed"]);
export const newsCategory = pgEnum("news_category", ["school_news", "events", "achievements", "digital_skills"]);
export const newsStatus = pgEnum("news_status", ["draft", "scheduled", "published"]);
export const calendarKind = pgEnum("calendar_kind", ["academic", "event", "holiday", "meeting"]);
export const lessonPlanStatus = pgEnum("lesson_plan_status", ["draft", "submitted", "approved", "returned"]);
export const assessmentKind = pgEnum("assessment_kind", ["assignment", "test"]);
export const questionType = pgEnum("question_type", ["multiple_choice", "short_answer"]);
export const submissionState = pgEnum("submission_state", ["not_started", "in_progress", "submitted", "late", "missed"]);

// ---------------------------------------------------------------------------------------------
// School set-up
// ---------------------------------------------------------------------------------------------
export const schoolSettings = pgTable(
  "school_settings",
  {
    id: smallint("id").primaryKey().default(1),
    schoolName: text("school_name").notNull(),
    motto: text("motto"),
    officePhone: text("office_phone"),
    officeEmail: citext("office_email"),
    address: text("address"),
    reportCardFooter: text("report_card_footer"),
    notifyNewEnquiry: boolean("notify_new_enquiry").notNull().default(true),
    notifyAbsenceSms: boolean("notify_absence_sms").notNull().default(true),
    notifyFeeReminders: boolean("notify_fee_reminders").notNull().default(false),
    notifyResultsReady: boolean("notify_results_ready").notNull().default(true),
    updatedAt: updatedAt(),
  },
  (t) => [check("school_settings_single_row", sql`${t.id} = 1`)],
);

export const academicYears = pgTable(
  "academic_years",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull().unique(),
    startsOn: day("starts_on").notNull(),
    endsOn: day("ends_on").notNull(),
    isCurrent: boolean("is_current").notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [
    check("academic_years_dates", sql`${t.endsOn} > ${t.startsOn}`),
    uniqueIndex("academic_years_one_current").on(t.isCurrent).where(sql`${t.isCurrent}`),
  ],
);

export const terms = pgTable(
  "terms",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    academicYearId: uuid("academic_year_id")
      .notNull()
      .references(() => academicYears.id, { onDelete: "cascade" }),
    name: termName("name").notNull(),
    startsOn: day("starts_on"),
    endsOn: day("ends_on"),
    isCurrent: boolean("is_current").notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [
    unique("terms_year_name").on(t.academicYearId, t.name),
    check("terms_dates", sql`${t.endsOn} is null or ${t.startsOn} is null or ${t.endsOn} > ${t.startsOn}`),
    uniqueIndex("terms_one_current").on(t.isCurrent).where(sql`${t.isCurrent}`),
  ],
);

export const feeSchedules = pgTable(
  "fee_schedules",
  {
    termId: uuid("term_id")
      .notNull()
      .references(() => terms.id, { onDelete: "cascade" }),
    level: schoolLevel("level").notNull(),
    amountPesewas: integer("amount_pesewas").notNull(),
    updatedAt: updatedAt(),
  },
  (t) => [primaryKey({ columns: [t.termId, t.level] }), check("fee_schedules_amount", sql`${t.amountPesewas} >= 0`)],
);

export const gradeBands = pgTable(
  "grade_bands",
  {
    grade: smallint("grade").primaryKey(),
    minTotal: smallint("min_total").notNull().unique(),
    remark: text("remark").notNull(),
  },
  (t) => [
    check("grade_bands_grade", sql`${t.grade} between 1 and 9`),
    check("grade_bands_min_total", sql`${t.minTotal} between 0 and 100`),
  ],
);

export const periods = pgTable(
  "periods",
  {
    period: smallint("period").primaryKey(),
    startsAt: time("starts_at").notNull(),
    endsAt: time("ends_at").notNull(),
    breakAfter: text("break_after"),
    breakEnds: time("break_ends"),
  },
  (t) => [
    check("periods_number", sql`${t.period} between 1 and 12`),
    check("periods_times", sql`${t.endsAt} > ${t.startsAt}`),
  ],
);

// ---------------------------------------------------------------------------------------------
// Accounts and people
// ---------------------------------------------------------------------------------------------
export const users = pgTable(
  "users",
  {
  id: uuid("id").primaryKey().defaultRandom(),
  role: userRole("role").notNull(),
  email: citext("email").unique(),
  phone: text("phone").unique(),
  loginCode: text("login_code").unique(),
  passwordHash: text("password_hash"),
  status: accountStatus("status").notNull().default("invited"),
  lastSignInAt: ts("last_sign_in_at"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  },
  (t) => [check("users_has_login", sql`${t.email} is not null or ${t.phone} is not null or ${t.loginCode} is not null`)],
);

export const rolePermissions = pgTable(
  "role_permissions",
  { role: userRole("role").notNull(), permission: text("permission").notNull() },
  (t) => [primaryKey({ columns: [t.role, t.permission] })],
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: ts("expires_at").notNull(),
    createdAt: createdAt(),
    userAgent: text("user_agent"),
    ip: inet("ip"),
  },
  (t) => [index("sessions_user").on(t.userId)],
);

export const passwordResets = pgTable("password_resets", {
  tokenHash: text("token_hash").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: ts("expires_at").notNull(),
  usedAt: ts("used_at"),
});

export const staff = pgTable(
  "staff",
  {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .unique()
    .references(() => users.id, { onDelete: "set null" }),
  staffNo: text("staff_no").notNull().unique(),
  title: text("title"),
  fullName: text("full_name").notNull(),
  role: userRole("role").notNull(),
  email: citext("email").notNull().unique(),
  phone: text("phone").notNull(),
  specialisms: text("specialisms").array().notNull().default(sql`'{}'`),
  joinedOn: day("joined_on").notNull(),
  active: boolean("active").notNull().default(true),
  pausedReason: text("paused_reason"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  },
  (t) => [check("staff_role", sql`${t.role} in ('admin', 'head_teacher', 'teacher', 'accountant', 'support')`)],
);

export const classes = pgTable(
  "classes",
  {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").notNull().unique(),
  name: text("name").notNull().unique(),
  level: schoolLevel("level").notNull(),
  room: text("room").notNull(),
  capacity: smallint("capacity").notNull(),
  classTeacherId: uuid("class_teacher_id").references(() => staff.id, { onDelete: "set null" }),
  sortOrder: smallint("sort_order").notNull().default(0),
  archivedAt: ts("archived_at"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  },
  (t) => [check("classes_capacity", sql`${t.capacity} > 0`)],
);

export const subjects = pgTable("subjects", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").notNull().unique(),
  name: text("name").notNull().unique(),
  sortOrder: smallint("sort_order").notNull().default(0),
});

export const classSubjects = pgTable(
  "class_subjects",
  {
    classId: uuid("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    subjectId: uuid("subject_id")
      .notNull()
      .references(() => subjects.id, { onDelete: "restrict" }),
    teacherId: uuid("teacher_id").references(() => staff.id, { onDelete: "set null" }),
  },
  (t) => [primaryKey({ columns: [t.classId, t.subjectId] }), index("class_subjects_teacher").on(t.teacherId)],
);

export const students = pgTable(
  "students",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .unique()
      .references(() => users.id, { onDelete: "set null" }),
    admissionNo: text("admission_no").notNull().unique(),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull(),
    gender: gender("gender").notNull(),
    dateOfBirth: day("date_of_birth").notNull(),
    classId: uuid("class_id").references(() => classes.id, { onDelete: "set null" }),
    status: studentStatus("status").notNull().default("active"),
    statusNote: text("status_note"),
    admittedOn: day("admitted_on").notNull(),
    leftOn: day("left_on"),
    medicalNotes: text("medical_notes"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check("students_left_on", sql`${t.status} = 'active' or ${t.leftOn} is not null`),
    index("students_class").on(t.classId).where(sql`${t.status} = 'active'`),
    index("students_name").on(sql`lower(${t.lastName})`, sql`lower(${t.firstName})`),
  ],
);

export const studentClassHistory = pgTable(
  "student_class_history",
  {
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    academicYearId: uuid("academic_year_id")
      .notNull()
      .references(() => academicYears.id, { onDelete: "cascade" }),
    classId: uuid("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "restrict" }),
    movedOn: day("moved_on").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.studentId, t.academicYearId, t.classId] })],
);

export const guardians = pgTable(
  "guardians",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .unique()
      .references(() => users.id, { onDelete: "set null" }),
    title: text("title"),
    fullName: text("full_name").notNull(),
    phone: text("phone").notNull(),
    email: citext("email"),
    secondContact: text("second_contact"),
    address: text("address"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("guardians_phone").on(t.phone)],
);

export const studentGuardians = pgTable(
  "student_guardians",
  {
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    guardianId: uuid("guardian_id")
      .notNull()
      .references(() => guardians.id, { onDelete: "cascade" }),
    relationship: text("relationship").notNull().default("Parent"),
    isPrimary: boolean("is_primary").notNull().default(false),
  },
  (t) => [
    primaryKey({ columns: [t.studentId, t.guardianId] }),
    uniqueIndex("student_guardians_one_primary").on(t.studentId).where(sql`${t.isPrimary}`),
  ],
);

// ---------------------------------------------------------------------------------------------
// Admissions
// ---------------------------------------------------------------------------------------------
export const enquiries = pgTable(
  "enquiries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    type: enquiryType("type").notNull(),
    name: text("name").notNull(),
    email: citext("email"),
    phone: text("phone"),
    detail: text("detail").notNull(),
    message: text("message"),
    status: enquiryStatus("status").notNull().default("new"),
    receivedAt: ts("received_at").notNull().defaultNow(),
    assignedTo: uuid("assigned_to").references(() => staff.id, { onDelete: "set null" }),
    studentId: uuid("student_id").references(() => students.id, { onDelete: "set null" }),
    updatedAt: updatedAt(),
  },
  (t) => [
    check("enquiries_contact", sql`${t.email} is not null or ${t.phone} is not null`),
    index("enquiries_status").on(t.status, t.receivedAt.desc()),
  ],
);

export const enquiryNotes = pgTable("enquiry_notes", {
  id: uuid("id").primaryKey().defaultRandom(),
  enquiryId: uuid("enquiry_id")
    .notNull()
    .references(() => enquiries.id, { onDelete: "cascade" }),
  authorId: uuid("author_id").references(() => staff.id, { onDelete: "set null" }),
  body: text("body").notNull(),
  createdAt: createdAt(),
});

// ---------------------------------------------------------------------------------------------
// Timetable, attendance, results
// ---------------------------------------------------------------------------------------------
export const timetableSlots = pgTable(
  "timetable_slots",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    termId: uuid("term_id")
      .notNull()
      .references(() => terms.id, { onDelete: "cascade" }),
    classId: uuid("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    day: weekday("day").notNull(),
    period: smallint("period")
      .notNull()
      .references(() => periods.period),
    subjectId: uuid("subject_id")
      .notNull()
      .references(() => subjects.id),
    teacherId: uuid("teacher_id").references(() => staff.id, { onDelete: "set null" }),
  },
  (t) => [
    unique("timetable_slot").on(t.termId, t.classId, t.day, t.period),
    uniqueIndex("timetable_teacher_clash").on(t.termId, t.teacherId, t.day, t.period).where(sql`${t.teacherId} is not null`),
  ],
);

export const attendanceRecords = pgTable(
  "attendance_records",
  {
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    date: day("date").notNull(),
    classId: uuid("class_id")
      .notNull()
      .references(() => classes.id),
    termId: uuid("term_id")
      .notNull()
      .references(() => terms.id),
    mark: attendanceMark("mark").notNull(),
    note: text("note"),
    recordedBy: uuid("recorded_by").references(() => staff.id, { onDelete: "set null" }),
    recordedAt: ts("recorded_at").notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.studentId, t.date] }),
    index("attendance_class_date").on(t.classId, t.date),
    index("attendance_term").on(t.termId, t.studentId),
  ],
);

export const results = pgTable(
  "results",
  {
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    subjectId: uuid("subject_id")
      .notNull()
      .references(() => subjects.id),
    termId: uuid("term_id")
      .notNull()
      .references(() => terms.id),
    classId: uuid("class_id")
      .notNull()
      .references(() => classes.id),
    classScore: smallint("class_score"),
    examScore: smallint("exam_score"),
    total: smallint("total").generatedAlwaysAs(sql`coalesce(class_score, 0) + coalesce(exam_score, 0)`),
    enteredBy: uuid("entered_by").references(() => staff.id, { onDelete: "set null" }),
    updatedAt: updatedAt(),
  },
  (t) => [
    primaryKey({ columns: [t.studentId, t.subjectId, t.termId] }),
    check("results_class_score", sql`${t.classScore} between 0 and 30`),
    check("results_exam_score", sql`${t.examScore} between 0 and 70`),
    index("results_class_subject").on(t.termId, t.classId, t.subjectId),
  ],
);

export const reportCards = pgTable(
  "report_cards",
  {
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    termId: uuid("term_id")
      .notNull()
      .references(() => terms.id),
    classId: uuid("class_id")
      .notNull()
      .references(() => classes.id),
    classTeacherRemark: text("class_teacher_remark"),
    headTeacherRemark: text("head_teacher_remark"),
    promotedToClassId: uuid("promoted_to_class_id").references(() => classes.id),
    nextTermBegins: day("next_term_begins"),
    releasedAt: ts("released_at"),
    updatedAt: updatedAt(),
  },
  (t) => [primaryKey({ columns: [t.studentId, t.termId] })],
);

// ---------------------------------------------------------------------------------------------
// Fees
// ---------------------------------------------------------------------------------------------
export const studentTermFees = pgTable(
  "student_term_fees",
  {
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    termId: uuid("term_id")
      .notNull()
      .references(() => terms.id),
    amountPesewas: integer("amount_pesewas").notNull(),
    discountNote: text("discount_note"),
  },
  (t) => [primaryKey({ columns: [t.studentId, t.termId] }), check("student_term_fees_amount", sql`${t.amountPesewas} >= 0`)],
);

export const receiptNumberSeq = pgSequence("receipt_number_seq", { startWith: 4100 });

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    receiptNo: text("receipt_no").notNull().unique(),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "restrict" }),
    termId: uuid("term_id")
      .notNull()
      .references(() => terms.id),
    amountPesewas: integer("amount_pesewas").notNull(),
    method: paymentMethod("method").notNull(),
    transactionRef: text("transaction_ref"),
    paidOn: day("paid_on").notNull(),
    recordedBy: uuid("recorded_by").references(() => staff.id, { onDelete: "set null" }),
    voidedAt: ts("voided_at"),
    voidReason: text("void_reason"),
    createdAt: createdAt(),
  },
  (t) => [
    check("payments_amount", sql`${t.amountPesewas} > 0`),
    index("payments_student_term").on(t.studentId, t.termId).where(sql`${t.voidedAt} is null`),
    index("payments_paid_on").on(t.paidOn.desc()),
  ],
);

// ---------------------------------------------------------------------------------------------
// Communication
// ---------------------------------------------------------------------------------------------
export const announcements = pgTable(
  "announcements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    audience: audience("audience").notNull(),
    pinned: boolean("pinned").notNull().default(false),
    authorId: uuid("author_id").references(() => staff.id, { onDelete: "set null" }),
    publishedAt: ts("published_at"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("announcements_published").on(t.publishedAt.desc()).where(sql`${t.publishedAt} is not null`)],
);

export const messages = pgTable(
  "messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    channel: messageChannel("channel").notNull(),
    audienceLabel: text("audience_label").notNull(),
    audienceFilter: jsonb("audience_filter").$type<AudienceFilter>().notNull(),
    subject: text("subject"),
    body: text("body").notNull(),
    sentBy: uuid("sent_by").references(() => staff.id, { onDelete: "set null" }),
    sentAt: ts("sent_at").notNull().defaultNow(),
  },
  (t) => [
    check("messages_email_subject", sql`${t.channel} = 'sms' or ${t.subject} is not null`),
    index("messages_sent_at").on(t.sentAt.desc()),
  ],
);

export const messageRecipients = pgTable(
  "message_recipients",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    messageId: uuid("message_id")
      .notNull()
      .references(() => messages.id, { onDelete: "cascade" }),
    guardianId: uuid("guardian_id").references(() => guardians.id, { onDelete: "set null" }),
    staffId: uuid("staff_id").references(() => staff.id, { onDelete: "set null" }),
    studentId: uuid("student_id").references(() => students.id, { onDelete: "set null" }),
    address: text("address").notNull(),
    status: deliveryStatus("status").notNull().default("queued"),
    providerRef: text("provider_ref"),
    error: text("error"),
    updatedAt: updatedAt(),
  },
  (t) => [index("message_recipients_message").on(t.messageId, t.status)],
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    detail: text("detail"),
    href: text("href").notNull(),
    createdAt: createdAt(),
    readAt: ts("read_at"),
  },
  (t) => [index("notifications_user_unread").on(t.userId, t.createdAt.desc()).where(sql`${t.readAt} is null`)],
);

// ---------------------------------------------------------------------------------------------
// Website and files
// ---------------------------------------------------------------------------------------------
export const files = pgTable(
  "files",
  {
  id: uuid("id").primaryKey().defaultRandom(),
  storageKey: text("storage_key").notNull().unique(),
  fileName: text("file_name").notNull(),
  mimeType: text("mime_type").notNull(),
  sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
  uploadedBy: uuid("uploaded_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  },
  (t) => [check("files_size", sql`${t.sizeBytes} >= 0`)],
);

export const newsPosts = pgTable(
  "news_posts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    slug: text("slug").notNull().unique(),
    category: newsCategory("category").notNull(),
    excerpt: text("excerpt").notNull(),
    body: text("body").notNull(),
    coverFileId: uuid("cover_file_id").references(() => files.id, { onDelete: "set null" }),
    coverPath: text("cover_path"),
    status: newsStatus("status").notNull().default("draft"),
    publishAt: ts("publish_at"),
    featured: boolean("featured").notNull().default(false),
    authorId: uuid("author_id").references(() => staff.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check("news_publish_at", sql`${t.status} = 'draft' or ${t.publishAt} is not null`),
    index("news_public").on(t.publishAt.desc()).where(sql`${t.status} <> 'draft'`),
  ],
);

export const calendarEvents = pgTable(
  "calendar_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    termId: uuid("term_id").references(() => terms.id, { onDelete: "set null" }),
    date: day("date").notNull(),
    endDate: day("end_date"),
    title: text("title").notNull(),
    description: text("description"),
    kind: calendarKind("kind").notNull().default("event"),
    isPublic: boolean("is_public").notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [
    check("calendar_events_dates", sql`${t.endDate} is null or ${t.endDate} >= ${t.date}`),
    index("calendar_events_date").on(t.date),
  ],
);

// ---------------------------------------------------------------------------------------------
// Teaching: lesson plans, weekly notes, assignments and tests
// ---------------------------------------------------------------------------------------------
export const lessonPlans = pgTable(
  "lesson_plans",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    teacherId: uuid("teacher_id")
      .notNull()
      .references(() => staff.id, { onDelete: "cascade" }),
    classId: uuid("class_id")
      .notNull()
      .references(() => classes.id),
    subjectId: uuid("subject_id")
      .notNull()
      .references(() => subjects.id),
    termId: uuid("term_id")
      .notNull()
      .references(() => terms.id),
    week: smallint("week").notNull(),
    topic: text("topic").notNull().default(""),
    objectives: text("objectives").notNull().default(""),
    activities: text("activities").notNull().default(""),
    resources: text("resources").notNull().default(""),
    assessment: text("assessment").notNull().default(""),
    status: lessonPlanStatus("status").notNull().default("draft"),
    feedback: text("feedback"),
    submittedAt: ts("submitted_at"),
    reviewedBy: uuid("reviewed_by").references(() => staff.id, { onDelete: "set null" }),
    reviewedAt: ts("reviewed_at"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    unique("lesson_plans_one_per_week").on(t.teacherId, t.classId, t.subjectId, t.termId, t.week),
    check("lesson_plans_week", sql`${t.week} between 1 and 20`),
    check("lesson_plans_returned_feedback", sql`${t.status} <> 'returned' or ${t.feedback} is not null`),
    index("lesson_plans_review").on(t.status, t.submittedAt.desc()),
  ],
);

export const weeklyNotes = pgTable(
  "weekly_notes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    teacherId: uuid("teacher_id")
      .notNull()
      .references(() => staff.id, { onDelete: "cascade" }),
    classId: uuid("class_id")
      .notNull()
      .references(() => classes.id),
    subjectId: uuid("subject_id")
      .notNull()
      .references(() => subjects.id),
    termId: uuid("term_id")
      .notNull()
      .references(() => terms.id),
    week: smallint("week").notNull(),
    title: text("title").notNull(),
    summary: text("summary").notNull().default(""),
    sections: jsonb("sections").$type<NoteSection[]>().notNull().default([]),
    keyWords: text("key_words").array().notNull().default(sql`'{}'`),
    publishedAt: ts("published_at"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [check("weekly_notes_week", sql`${t.week} between 1 and 20`), index("weekly_notes_class").on(t.classId, t.termId, t.week.desc()).where(sql`${t.publishedAt} is not null`)],
);

export const weeklyNoteFiles = pgTable(
  "weekly_note_files",
  {
    noteId: uuid("note_id")
      .notNull()
      .references(() => weeklyNotes.id, { onDelete: "cascade" }),
    fileId: uuid("file_id")
      .notNull()
      .references(() => files.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.noteId, t.fileId] })],
);

export const assessments = pgTable(
  "assessments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kind: assessmentKind("kind").notNull(),
    title: text("title").notNull(),
    classId: uuid("class_id")
      .notNull()
      .references(() => classes.id),
    subjectId: uuid("subject_id")
      .notNull()
      .references(() => subjects.id),
    teacherId: uuid("teacher_id")
      .notNull()
      .references(() => staff.id),
    termId: uuid("term_id")
      .notNull()
      .references(() => terms.id),
    instructions: text("instructions").notNull().default(""),
    opensAt: ts("opens_at").notNull(),
    closesAt: ts("closes_at").notNull(),
    published: boolean("published").notNull().default(false),
    durationMinutes: smallint("duration_minutes"),
    allowLate: boolean("allow_late").notNull().default(false),
    totalMarks: smallint("total_marks").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check("assessments_window", sql`${t.closesAt} > ${t.opensAt}`),
    check("assessments_total_marks", sql`${t.totalMarks} > 0`),
    check("assessments_duration_range", sql`${t.durationMinutes} is null or ${t.durationMinutes} between 1 and 300`),
    check("assessments_duration_tests_only", sql`${t.kind} = 'test' or ${t.durationMinutes} is null`),
    check("assessments_late_assignments_only", sql`${t.kind} = 'assignment' or ${t.allowLate} = false`),
    index("assessments_class_open").on(t.classId, t.closesAt).where(sql`${t.published}`),
    index("assessments_teacher").on(t.teacherId, t.closesAt.desc()),
  ],
);

export const assessmentQuestions = pgTable(
  "assessment_questions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    assessmentId: uuid("assessment_id")
      .notNull()
      .references(() => assessments.id, { onDelete: "cascade" }),
    position: smallint("position").notNull(),
    type: questionType("type").notNull(),
    prompt: text("prompt").notNull(),
    options: text("options").array(),
    answerIndex: smallint("answer_index"),
    marks: smallint("marks").notNull(),
  },
  (t) => [
    unique("assessment_questions_position").on(t.assessmentId, t.position),
    check("assessment_questions_marks", sql`${t.marks} > 0`),
    check(
      "assessment_questions_mc_answer",
      sql`${t.type} = 'short_answer' or (${t.options} is not null and ${t.answerIndex} is not null and ${t.answerIndex} >= 0 and ${t.answerIndex} < cardinality(${t.options}))`,
    ),
  ],
);

export const assessmentFiles = pgTable(
  "assessment_files",
  {
    assessmentId: uuid("assessment_id")
      .notNull()
      .references(() => assessments.id, { onDelete: "cascade" }),
    fileId: uuid("file_id")
      .notNull()
      .references(() => files.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.assessmentId, t.fileId] })],
);

export const submissions = pgTable(
  "submissions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    assessmentId: uuid("assessment_id")
      .notNull()
      .references(() => assessments.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    state: submissionState("state").notNull().default("not_started"),
    startedAt: ts("started_at"),
    dueAt: ts("due_at"),
    submittedAt: ts("submitted_at"),
    textAnswer: text("text_answer"),
    score: smallint("score"),
    feedback: text("feedback"),
    markedBy: uuid("marked_by").references(() => staff.id, { onDelete: "set null" }),
    returnedAt: ts("returned_at"),
    updatedAt: updatedAt(),
  },
  (t) => [
    unique("submissions_one_per_learner").on(t.assessmentId, t.studentId),
    check("submissions_score", sql`${t.score} is null or ${t.score} >= 0`),
    index("submissions_student").on(t.studentId, t.state),
  ],
);

export const submissionAnswers = pgTable(
  "submission_answers",
  {
    submissionId: uuid("submission_id")
      .notNull()
      .references(() => submissions.id, { onDelete: "cascade" }),
    questionId: uuid("question_id")
      .notNull()
      .references(() => assessmentQuestions.id, { onDelete: "cascade" }),
    choiceIndex: smallint("choice_index"),
    answerText: text("answer_text"),
    marksAwarded: smallint("marks_awarded"),
  },
  (t) => [
    primaryKey({ columns: [t.submissionId, t.questionId] }),
    check("submission_answers_marks", sql`${t.marksAwarded} is null or ${t.marksAwarded} >= 0`),
  ],
);

export const submissionFiles = pgTable(
  "submission_files",
  {
    submissionId: uuid("submission_id")
      .notNull()
      .references(() => submissions.id, { onDelete: "cascade" }),
    fileId: uuid("file_id")
      .notNull()
      .references(() => files.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.submissionId, t.fileId] })],
);

// ---------------------------------------------------------------------------------------------
// Audit trail
// ---------------------------------------------------------------------------------------------
export const auditLog = pgTable(
  "audit_log",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    entity: text("entity").notNull(),
    entityId: text("entity_id"),
    changes: jsonb("changes"),
    at: ts("at").notNull().defaultNow(),
  },
  (t) => [index("audit_log_entity").on(t.entity, t.entityId, t.at.desc())],
);

// The three views (student_fee_balances, student_term_attendance, result_positions) are created in a
// hand-written migration and described for queries in ./views.ts.
