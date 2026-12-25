import type {
  PortalNotification,
  SentMessage,
  AdminNavGroup,
  Announcement,
  CalendarEvent,
  Enquiry,
  FeeStatus,
  Payment,
  ResultRow,
  SchoolClass,
  StaffMember,
  Student,
  Subject,
} from "@/types/admin";

// SAMPLE DATA for the admin portal UI. Every name, number and record here is invented so the
// screens can be designed and reviewed. Replace these exports with API calls once apps/api has
// the matching endpoints; the screens only depend on the shapes in types/admin.ts.

export const CURRENT_TERM = "First Term";
export const ACADEMIC_YEAR = "2026/2027";

/** Term fees per level, in Ghana cedis. */
export const TERM_FEES: Record<SchoolClass["level"], number> = {
  "Crèche & Nursery": 1800,
  Kindergarten: 2100,
  Primary: 2600,
  JHS: 3200,
};

export const adminNav: AdminNavGroup[] = [
  {
    title: "Overview",
    items: [{ label: "Dashboard", href: "/admin", icon: "grid" }],
  },
  {
    title: "People",
    items: [
      { label: "Students", href: "/admin/students", icon: "graduation" },
      { label: "Staff", href: "/admin/staff", icon: "briefcase" },
      { label: "Admissions", href: "/admin/admissions", icon: "inbox", badge: 4 },
    ],
  },
  {
    title: "Academics",
    items: [
      { label: "Classes", href: "/admin/classes", icon: "users" },
      { label: "Timetable", href: "/admin/timetable", icon: "calendar" },
      { label: "Attendance", href: "/admin/attendance", icon: "clipboard" },
      { label: "Results", href: "/admin/results", icon: "chart" },
      { label: "Lesson plans", href: "/admin/lesson-plans", icon: "book", badge: 4 },
    ],
  },
  {
    title: "Office",
    items: [
      { label: "Fees", href: "/admin/fees", icon: "wallet" },
      { label: "Messages", href: "/admin/messages", icon: "message" },
      { label: "Announcements", href: "/admin/announcements", icon: "megaphone" },
      { label: "Website news", href: "/admin/news", icon: "newspaper" },
      { label: "Settings", href: "/admin/settings", icon: "settings" },
    ],
  },
];

export const staff: StaffMember[] = [
  { id: "t01", name: "Mrs. Comfort Asante", role: "Head Teacher", email: "c.asante@childtimeprep.edu.gh", phone: "024 555 0101", classIds: [], subjects: [], joinedOn: "2004-09-06", active: true },
  { id: "t02", name: "Ms. Abena Owusu", role: "Teacher", email: "a.owusu@childtimeprep.edu.gh", phone: "024 555 0102", classIds: ["creche"], subjects: ["Early years"], joinedOn: "2015-01-12", active: true },
  { id: "t03", name: "Mrs. Esi Mensah", role: "Teacher", email: "e.mensah@childtimeprep.edu.gh", phone: "024 555 0103", classIds: ["n1"], subjects: ["Early years"], joinedOn: "2017-09-04", active: true },
  { id: "t04", name: "Ms. Akosua Boateng", role: "Teacher", email: "a.boateng@childtimeprep.edu.gh", phone: "024 555 0104", classIds: ["n2"], subjects: ["Early years"], joinedOn: "2019-09-02", active: true },
  { id: "t05", name: "Mrs. Adwoa Darko", role: "Teacher", email: "a.darko@childtimeprep.edu.gh", phone: "024 555 0105", classIds: ["kg1"], subjects: ["Literacy", "Numeracy"], joinedOn: "2012-09-03", active: true },
  { id: "t06", name: "Ms. Efua Amoah", role: "Teacher", email: "e.amoah@childtimeprep.edu.gh", phone: "024 555 0106", classIds: ["kg2"], subjects: ["Literacy", "Numeracy"], joinedOn: "2018-01-08", active: true },
  { id: "t07", name: "Mr. Kwame Addo", role: "Teacher", email: "k.addo@childtimeprep.edu.gh", phone: "024 555 0107", classIds: ["b1"], subjects: ["English", "Mathematics"], joinedOn: "2016-09-05", active: true },
  { id: "t08", name: "Mrs. Yaa Ofori", role: "Teacher", email: "y.ofori@childtimeprep.edu.gh", phone: "024 555 0108", classIds: ["b2"], subjects: ["English", "Mathematics"], joinedOn: "2011-09-05", active: true },
  { id: "t09", name: "Mr. Kofi Agyeman", role: "Teacher", email: "k.agyeman@childtimeprep.edu.gh", phone: "024 555 0109", classIds: ["b3"], subjects: ["Science", "Computing"], joinedOn: "2020-09-07", active: true },
  { id: "t10", name: "Ms. Ama Sarpong", role: "Teacher", email: "a.sarpong@childtimeprep.edu.gh", phone: "024 555 0110", classIds: ["b4"], subjects: ["English", "Creative Arts"], joinedOn: "2014-09-01", active: true },
  { id: "t11", name: "Mr. Yaw Tetteh", role: "Teacher", email: "y.tetteh@childtimeprep.edu.gh", phone: "024 555 0111", classIds: ["b5"], subjects: ["Mathematics", "Science"], joinedOn: "2013-01-07", active: true },
  { id: "t12", name: "Mrs. Afua Quaye", role: "Teacher", email: "a.quaye@childtimeprep.edu.gh", phone: "024 555 0112", classIds: ["b6"], subjects: ["Our World Our People", "RME"], joinedOn: "2010-09-06", active: true },
  { id: "t13", name: "Mr. Kwabena Nkrumah", role: "Teacher", email: "k.nkrumah@childtimeprep.edu.gh", phone: "024 555 0113", classIds: ["jhs1"], subjects: ["Mathematics"], joinedOn: "2009-09-07", active: true },
  { id: "t14", name: "Mr. Emmanuel Osei", role: "Teacher", email: "e.osei@childtimeprep.edu.gh", phone: "024 555 0114", classIds: ["jhs2"], subjects: ["Integrated Science"], joinedOn: "2015-09-07", active: true },
  { id: "t15", name: "Mrs. Grace Antwi", role: "Teacher", email: "g.antwi@childtimeprep.edu.gh", phone: "024 555 0115", classIds: ["jhs3"], subjects: ["English Language"], joinedOn: "2008-09-01", active: true },
  { id: "t16", name: "Mr. Samuel Lartey", role: "Teacher", email: "s.lartey@childtimeprep.edu.gh", phone: "024 555 0116", classIds: [], subjects: ["Computing", "Career Technology"], joinedOn: "2021-09-06", active: true },
  { id: "t17", name: "Ms. Linda Acheampong", role: "Teacher", email: "l.acheampong@childtimeprep.edu.gh", phone: "024 555 0117", classIds: [], subjects: ["French", "Ghanaian Language"], joinedOn: "2022-01-10", active: false },
  { id: "t18", name: "Mr. Isaac Annan", role: "Administrator", email: "i.annan@childtimeprep.edu.gh", phone: "024 555 0118", classIds: [], subjects: [], joinedOn: "2012-03-01", active: true },
  { id: "t19", name: "Mrs. Rita Boadu", role: "Accountant", email: "r.boadu@childtimeprep.edu.gh", phone: "024 555 0119", classIds: [], subjects: [], joinedOn: "2016-05-02", active: true },
  { id: "t20", name: "Mr. Daniel Kumi", role: "Support", email: "d.kumi@childtimeprep.edu.gh", phone: "024 555 0120", classIds: [], subjects: [], joinedOn: "2018-02-05", active: true },
];

export const classes: SchoolClass[] = [
  { id: "creche", name: "Crèche", level: "Crèche & Nursery", teacherId: "t02", room: "Block A · 1", capacity: 15 },
  { id: "n1", name: "Nursery 1", level: "Crèche & Nursery", teacherId: "t03", room: "Block A · 2", capacity: 20 },
  { id: "n2", name: "Nursery 2", level: "Crèche & Nursery", teacherId: "t04", room: "Block A · 3", capacity: 20 },
  { id: "kg1", name: "KG 1", level: "Kindergarten", teacherId: "t05", room: "Block A · 4", capacity: 25 },
  { id: "kg2", name: "KG 2", level: "Kindergarten", teacherId: "t06", room: "Block A · 5", capacity: 25 },
  { id: "b1", name: "Basic 1", level: "Primary", teacherId: "t07", room: "Block B · 1", capacity: 30 },
  { id: "b2", name: "Basic 2", level: "Primary", teacherId: "t08", room: "Block B · 2", capacity: 30 },
  { id: "b3", name: "Basic 3", level: "Primary", teacherId: "t09", room: "Block B · 3", capacity: 30 },
  { id: "b4", name: "Basic 4", level: "Primary", teacherId: "t10", room: "Block B · 4", capacity: 30 },
  { id: "b5", name: "Basic 5", level: "Primary", teacherId: "t11", room: "Block B · 5", capacity: 30 },
  { id: "b6", name: "Basic 6", level: "Primary", teacherId: "t12", room: "Block B · 6", capacity: 30 },
  { id: "jhs1", name: "JHS 1", level: "JHS", teacherId: "t13", room: "Block C · 1", capacity: 35 },
  { id: "jhs2", name: "JHS 2", level: "JHS", teacherId: "t14", room: "Block C · 2", capacity: 35 },
  { id: "jhs3", name: "JHS 3", level: "JHS", teacherId: "t15", room: "Block C · 3", capacity: 35 },
];

// Students are generated from name lists so there is enough data to page, search and filter.
const FIRST_NAMES = {
  Male: ["Kwame", "Kofi", "Kwabena", "Yaw", "Kwaku", "Kojo", "Nana", "Elikem", "Selorm", "Nii", "Fiifi", "Jeffrey", "Daniel", "Caleb"],
  Female: ["Ama", "Akosua", "Abena", "Adwoa", "Efua", "Yaa", "Afia", "Esi", "Dzifa", "Naa", "Maame", "Priscilla", "Nhyira", "Elorm"],
} as const;
const LAST_NAMES = [
  "Mensah", "Owusu", "Asante", "Boateng", "Osei", "Agyeman", "Darko", "Addo", "Tetteh", "Quaye",
  "Ofori", "Amoah", "Sarpong", "Lartey", "Annan", "Adjei", "Frimpong", "Kumi", "Ansah", "Bekoe",
];
const GUARDIAN_TITLES = ["Mr.", "Mrs.", "Dr.", "Ms."];
const FEE_CYCLE: FeeStatus[] = ["Paid", "Paid", "Part paid", "Paid", "Owing", "Paid", "Part paid"];
const BIRTH_YEAR: Record<string, number> = {
  creche: 2024, n1: 2023, n2: 2022, kg1: 2021, kg2: 2020, b1: 2019, b2: 2018, b3: 2017,
  b4: 2016, b5: 2015, b6: 2014, jhs1: 2013, jhs2: 2012, jhs3: 2011,
};

export const students: Student[] = classes.flatMap((cls, c) =>
  Array.from({ length: 5 + (c % 3) }, (_, i): Student => {
    const n = c * 7 + i;
    const gender = n % 2 === 0 ? "Female" : "Male";
    const first = FIRST_NAMES[gender][(n * 5) % FIRST_NAMES[gender].length];
    const last = LAST_NAMES[(n * 3 + c) % LAST_NAMES.length];
    const month = String((n % 12) + 1).padStart(2, "0");
    const day = String((n % 27) + 1).padStart(2, "0");
    return {
      id: `CT${String(1000 + n)}`,
      firstName: first,
      lastName: last,
      gender,
      dateOfBirth: `${BIRTH_YEAR[cls.id]}-${month}-${day}`,
      classId: cls.id,
      guardian: `${GUARDIAN_TITLES[n % 4]} ${LAST_NAMES[(n * 3 + c) % LAST_NAMES.length]}`,
      guardianPhone: `0${[24, 20, 54, 55, 27][n % 5]} ${String(300 + n).padStart(3, "0")} ${String(1000 + n * 37).slice(-4)}`,
      admittedOn: `${2026 - (c % 6)}-09-0${(n % 7) + 1}`,
      status: n === 11 ? "Withdrawn" : "Active",
      feeStatus: FEE_CYCLE[n % FEE_CYCLE.length],
      attendance: 82 + ((n * 7) % 18),
    };
  }),
);

export const subjects: Subject[] = [
  { id: "eng", name: "English Language" },
  { id: "math", name: "Mathematics" },
  { id: "sci", name: "Integrated Science" },
  { id: "soc", name: "Social Studies" },
  { id: "comp", name: "Computing" },
  { id: "rme", name: "Religious & Moral Education" },
  { id: "cad", name: "Creative Arts & Design" },
  { id: "fre", name: "French" },
];

/** Sample scores for one class and subject; seeded so each pair shows different marks. */
export function sampleResults(classId: string, subjectId: string): ResultRow[] {
  const seed = (classId + subjectId).split("").reduce((a, ch) => a + ch.charCodeAt(0), 0);
  return students
    .filter((s) => s.classId === classId && s.status === "Active")
    .map((s, i) => ({
      studentId: s.id,
      classScore: 14 + ((seed + i * 11) % 16),
      examScore: 30 + ((seed * 3 + i * 17) % 40),
    }));
}

export const enquiries: Enquiry[] = [
  { id: "e01", type: "Admission", name: "Mrs. Abigail Nartey", email: "abigail.n@example.com", phone: "024 811 2034", detail: "KG · Second Term, 2026/2027", message: "We are relocating to North Legon in January and would like a place for our daughter in KG 1.", receivedAt: "2026-12-04T09:12:00", status: "New" },
  { id: "e02", type: "School visit", name: "Mr. Prince Ankrah", phone: "020 554 9012", detail: "Tue 8 Dec 2026, 10:00", message: "Would like to see the JHS block and the computer lab.", receivedAt: "2026-12-04T07:40:00", status: "New" },
  { id: "e03", type: "Digital skills", name: "Ms. Doris Amponsah", email: "doris.amp@example.com", detail: "Workforce · Office productivity", receivedAt: "2026-12-03T16:05:00", status: "New" },
  { id: "e04", type: "Admission", name: "Dr. Richard Ocran", email: "r.ocran@example.com", phone: "054 230 7781", detail: "JHS · First Term, 2027/2028", message: "Son currently in Basic 6 elsewhere. Please share the entrance assessment dates.", receivedAt: "2026-12-03T11:22:00", status: "New" },
  { id: "e05", type: "Admission", name: "Mrs. Patience Dogbe", phone: "027 662 1180", detail: "Nursery · Second Term, 2026/2027", receivedAt: "2026-12-02T14:48:00", status: "Contacted" },
  { id: "e06", type: "School visit", name: "Mr. & Mrs. Badu", email: "badu.family@example.com", detail: "Fri 4 Dec 2026, 09:30", receivedAt: "2026-12-01T10:15:00", status: "Visit booked" },
  { id: "e07", type: "Admission", name: "Ms. Joyce Appiah", email: "joyce.appiah@example.com", phone: "055 901 4423", detail: "Primary · Second Term, 2026/2027", message: "Twins, entering Basic 3.", receivedAt: "2026-11-28T08:30:00", status: "Offered" },
  { id: "e08", type: "Digital skills", name: "Mr. Edem Kpodo", phone: "024 109 8873", detail: "JHS Student · Coding for beginners", receivedAt: "2026-11-27T17:02:00", status: "Contacted" },
  { id: "e09", type: "Admission", name: "Mrs. Gifty Larbi", email: "gifty.l@example.com", detail: "Kindergarten · First Term, 2026/2027", receivedAt: "2026-11-20T12:10:00", status: "Closed" },
];

export const payments: Payment[] = students
  .filter((s) => s.feeStatus !== "Owing")
  .slice(0, 24)
  .map((s, i) => {
    const level = classes.find((c) => c.id === s.classId)!.level;
    const full = TERM_FEES[level];
    return {
      id: `p${i + 1}`,
      studentId: s.id,
      amount: s.feeStatus === "Paid" ? full : Math.round(full / 2),
      method: (["Mobile money", "Bank transfer", "Cash"] as const)[i % 3],
      reference: `RCT-26-${String(4100 + i * 7)}`,
      paidOn: `2026-${i < 12 ? "09" : "10"}-${String((i % 26) + 2).padStart(2, "0")}`,
    };
  })
  .sort((a, b) => b.paidOn.localeCompare(a.paidOn));

export const announcements: Announcement[] = [
  { id: "a1", title: "Examinations continue 7 – 11 December", body: "End of First Term examinations continue from Monday 7 to Friday 11 December. Learners should arrive on time with their stationery.", audience: "Everyone", author: "Mrs. Comfort Asante", publishedAt: "2026-12-01T08:00:00", pinned: true },
  { id: "a2", title: "Carols Day and vacation", body: "Carols Day takes place in the week of 14 December and the term ends on Thursday 17 December. The reopening date will be shared before the holidays.", audience: "Parents", author: "Mr. Isaac Annan", publishedAt: "2026-11-28T10:30:00" },
  { id: "a3", title: "BECE mock registration", body: "JHS 3 parents: please confirm your ward's details for the mock BECE with the class teacher by 12 December.", audience: "JHS", author: "Mrs. Grace Antwi", publishedAt: "2026-11-25T13:00:00" },
  { id: "a4", title: "Staff meeting: report cards", body: "All class teachers to submit term results by Monday 14 December for report card printing.", audience: "Staff", author: "Mrs. Comfort Asante", publishedAt: "2026-11-24T15:45:00" },
  { id: "a5", title: "Second term fee schedule", body: "Draft: fees for the Second Term and payment options.", audience: "Parents", author: "Mrs. Rita Boadu" },
];

// Dates follow the school's First Term calendar in home-content.ts (termCalendar).
export const calendar: CalendarEvent[] = [
  { date: "2026-12-07", title: "Examinations, week 2", kind: "Academic" },
  { date: "2026-12-11", title: "Examinations end", kind: "Academic" },
  { date: "2026-12-14", title: "Results due from class teachers", kind: "Meeting" },
  { date: "2026-12-14", title: "Carols Day week", kind: "Event" },
  { date: "2026-12-17", title: "Term ends: vacation", kind: "Holiday" },
];

// Lookups shared by the screens.
export const findClass = (id: string) => classes.find((c) => c.id === id);
export const findStaff = (id: string) => staff.find((s) => s.id === id);
export const findStudent = (id: string) => students.find((s) => s.id === id);
export const studentName = (s: Pick<Student, "firstName" | "lastName">) => `${s.firstName} ${s.lastName}`;
export const classSize = (classId: string) =>
  students.filter((s) => s.classId === classId && s.status === "Active").length;
export const termFeeFor = (classId: string) => TERM_FEES[findClass(classId)?.level ?? "Primary"];

/** Amount still owed this term. Part-paid accounts have paid half in the sample data. */
export function feeBalance(student: Student): number {
  const due = termFeeFor(student.classId);
  if (student.feeStatus === "Paid") return 0;
  if (student.feeStatus === "Owing") return due;
  return due - Math.round(due / 2);
}

/** GES-style grade for a total out of 100 (JHS 1–9 scale). */
export function gradeFor(total: number): { grade: number; remark: string } {
  const bands: [number, number, string][] = [
    [80, 1, "Highest"], [70, 2, "Higher"], [65, 3, "High"], [60, 4, "High average"],
    [55, 5, "Average"], [50, 6, "Low average"], [45, 7, "Low"], [40, 8, "Lower"], [0, 9, "Lowest"],
  ];
  const [, grade, remark] = bands.find(([min]) => total >= min)!;
  return { grade, remark };
}

export const cedis = (n: number) =>
  `GH₵ ${n.toLocaleString("en-GH", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;

export const formatDate = (iso: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) =>
  new Date(iso).toLocaleDateString("en-GB", opts);

/** SMS and email already sent from the portal (sample). */
export const sentMessages: SentMessage[] = [
  { id: "m1", channel: "SMS", audience: "Parents · whole school", recipients: 92, body: "Child Time Prep: End of First Term exams continue Mon 7 – Fri 11 Dec. Please ensure your ward arrives by 7:30am.", sentAt: "2026-12-05T08:15:00", sentBy: "Mr. Isaac Annan", delivered: 90 },
  { id: "m2", channel: "SMS", audience: "Parents with a fee balance", recipients: 27, body: "Child Time Prep: a reminder that First Term fees are due before 17 Dec. Pay by MoMo or at the office. Thank you.", sentAt: "2026-12-02T10:00:00", sentBy: "Mrs. Rita Boadu", delivered: 26 },
  { id: "m3", channel: "Email", audience: "Parents · JHS 3", recipients: 7, subject: "Mock BECE registration", body: "Dear parent, please confirm your ward's details for the mock BECE with the class teacher by 12 December.", sentAt: "2026-11-25T13:05:00", sentBy: "Mrs. Grace Antwi" },
  { id: "m4", channel: "Email", audience: "All staff", recipients: 20, subject: "Report card deadline", body: "All class teachers to submit term results by Monday 14 December for report card printing.", sentAt: "2026-11-24T15:50:00", sentBy: "Mrs. Comfort Asante" },
  { id: "m5", channel: "SMS", audience: "Guardian of Kofi Osei", recipients: 1, body: "Child Time Prep: Kofi was absent today. Please call the office if you have not already informed the class teacher.", sentAt: "2026-11-20T11:40:00", sentBy: "Mr. Isaac Annan", delivered: 1 },
];

/** Items in the admin's notification bell (sample). */
export const adminNotifications: PortalNotification[] = [
  { id: "n1", title: "New admission enquiry", detail: "Mrs. Abigail Nartey · KG, Second Term", href: "/admin/admissions", at: "2026-12-04T09:12:00", unread: true },
  { id: "n2", title: "Lesson plan submitted", detail: "Mr. Kwabena Nkrumah · JHS 2 Mathematics, week 14", href: "/admin/lesson-plans", at: "2026-12-03T18:20:00", unread: true },
  { id: "n3", title: "School visit request", detail: "Mr. Prince Ankrah · Tue 8 Dec, 10:00", href: "/admin/admissions", at: "2026-12-04T07:40:00", unread: true },
  { id: "n4", title: "Payment received", detail: "Mobile money · RCT-26-4100", href: "/admin/fees?tab=payments", at: "2026-10-27T09:00:00" },
  { id: "n5", title: "Results due", detail: "Class teachers submit by Mon 14 Dec", href: "/admin/results", at: "2026-11-24T15:45:00" },
];
