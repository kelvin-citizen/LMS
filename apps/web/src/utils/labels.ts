/**
 * Words the screens show for the API's stored values ("part_paid" → "Part paid"), and small
 * formatting helpers for API data. Pair a label with statusTone() from components/admin/ui for
 * badge colours.
 */
import type {
  AccountStatus,
  AttendanceMark,
  Audience,
  CalendarKind,
  DeliveryStatus,
  EnquiryStatus,
  EnquiryType,
  FeeStatus,
  Gender,
  LessonPlanStatus,
  MessageChannel,
  NewsCategory,
  NewsStatus,
  PaymentMethod,
  Role,
  SchoolLevel,
  StudentStatus,
  TermName,
} from "@/types/api";

export const feeStatusLabel: Record<FeeStatus, string> = { paid: "Paid", part_paid: "Part paid", owing: "Owing" };
export const studentStatusLabel: Record<StudentStatus, string> = { active: "Active", withdrawn: "Withdrawn", graduated: "Graduated" };
export const genderLabel: Record<Gender, string> = { female: "Female", male: "Male" };
export const paymentMethodLabel: Record<PaymentMethod, string> = { cash: "Cash", mobile_money: "Mobile money", bank_transfer: "Bank transfer" };
export const enquiryTypeLabel: Record<EnquiryType, string> = { admission: "Admission", school_visit: "School visit", digital_skills: "Digital skills" };
export const enquiryStatusLabel: Record<EnquiryStatus, string> = {
  new: "New",
  contacted: "Contacted",
  visit_booked: "Visit booked",
  offered: "Offered",
  closed: "Closed",
};
export const attendanceMarkLabel: Record<AttendanceMark, string> = { present: "Present", absent: "Absent", late: "Late", excused: "Excused" };
export const roleLabel: Record<Role, string> = {
  admin: "Administrator",
  head_teacher: "Head teacher",
  teacher: "Teacher",
  accountant: "Accountant",
  support: "Support staff",
  parent: "Parent",
  student: "Learner",
};
export const accountStatusLabel: Record<AccountStatus, string> = { invited: "Invited", active: "Active", paused: "Paused" };
export const schoolLevelLabel: Record<SchoolLevel, string> = {
  creche_nursery: "Crèche & Nursery",
  kindergarten: "Kindergarten",
  primary: "Primary",
  jhs: "JHS",
};
export const termNameLabel: Record<TermName, string> = { first: "First Term", second: "Second Term", third: "Third Term" };
export const audienceLabel: Record<Audience, string> = { everyone: "Everyone", parents: "Parents", staff: "Staff", jhs: "JHS" };
export const channelLabel: Record<MessageChannel, string> = { sms: "SMS", email: "Email" };
export const deliveryStatusLabel: Record<DeliveryStatus, string> = { queued: "Queued", sent: "Sent", delivered: "Delivered", failed: "Failed" };
export const newsCategoryLabel: Record<NewsCategory, string> = {
  school_news: "School news",
  events: "Events",
  achievements: "Achievements",
  digital_skills: "Digital skills",
};
export const newsStatusLabel: Record<NewsStatus, string> = { draft: "Draft", scheduled: "Scheduled", published: "Published" };
export const calendarKindLabel: Record<CalendarKind, string> = { academic: "Academic", event: "Event", holiday: "Holiday", meeting: "Meeting" };
export const lessonPlanStatusLabel: Record<LessonPlanStatus, string> = {
  draft: "Draft",
  submitted: "Submitted",
  approved: "Approved",
  returned: "Returned",
};

/** "Mrs. Comfort Asante" from a staff record's title and full name. */
export const staffName = (s: { title?: string | null; fullName?: string | null; name?: string | null }) =>
  [s.title, s.fullName ?? s.name].filter(Boolean).join(" ");

/** "7 Dec 2026" from an ISO date or date-time; "—" when empty. */
export function formatDay(iso: string | null | undefined, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  if (!iso) return "—";
  // A bare date ("2026-12-07") is read as local midnight so it never shifts a day.
  const date = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T00:00:00`) : new Date(iso);
  return date.toLocaleDateString("en-GB", opts);
}

/** "7 Dec, 09:30" from an ISO date-time. */
export const formatDateTime = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";

/** Today as "2026-12-07" in local time. */
export function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
