/**
 * Sample data for a development database: the same invented school the portal screens show today
 * (apps/web/src/utils/*-data.ts), so the screens look the same once they read from the API.
 *
 *   pnpm --filter api db:seed            # empty database only
 *   pnpm --filter api db:seed --reset    # wipe all school data first (keeps reference data)
 *
 * Staff accounts get the password in SEED_PASSWORD (apps/api/.env). Without it they are left as
 * "invited" and cannot sign in. Refuses to run with NODE_ENV=production, and refuses a non-local
 * database unless SEED_ALLOW_REMOTE=1 (for a Neon dev branch; never the production branch).
 */
import { count, sql } from 'drizzle-orm';
import { hashPassword } from '../common/auth/crypto';
import { ensureTermFees } from '../common/term-fees';
import { createDb } from './client';
import * as t from './schema';
import type { Database } from '../types/database';
import type { SchoolLevel } from '../types/common';

const url = process.env.DATABASE_URL ?? '';
const reset = process.argv.includes('--reset');

function guard() {
  if (process.env.NODE_ENV === 'production') throw new Error('Refusing to seed with NODE_ENV=production.');
  const local = /@(localhost|127\.0\.0\.1|\[::1\])[:/]/.test(url);
  if (!local && process.env.SEED_ALLOW_REMOTE !== '1') {
    throw new Error('DATABASE_URL is not a local database. For a Neon *dev* branch set SEED_ALLOW_REMOTE=1. Never seed production.');
  }
}

// ---------------------------------------------------------------------------------------------
// Sample data (mirrors apps/web/src/utils)
// ---------------------------------------------------------------------------------------------
const ROLE = { 'Head Teacher': 'head_teacher', Teacher: 'teacher', Administrator: 'admin', Accountant: 'accountant', Support: 'support' } as const;

const STAFF: [code: string, name: string, role: keyof typeof ROLE, email: string, phone: string, specialisms: string[], joined: string, active: boolean][] = [
  ['t01', 'Mrs. Comfort Asante', 'Head Teacher', 'c.asante', '024 555 0101', [], '2004-09-06', true],
  ['t02', 'Ms. Abena Owusu', 'Teacher', 'a.owusu', '024 555 0102', ['Early years'], '2015-01-12', true],
  ['t03', 'Mrs. Esi Mensah', 'Teacher', 'e.mensah', '024 555 0103', ['Early years'], '2017-09-04', true],
  ['t04', 'Ms. Akosua Boateng', 'Teacher', 'a.boateng', '024 555 0104', ['Early years'], '2019-09-02', true],
  ['t05', 'Mrs. Adwoa Darko', 'Teacher', 'a.darko', '024 555 0105', ['Literacy', 'Numeracy'], '2012-09-03', true],
  ['t06', 'Ms. Efua Amoah', 'Teacher', 'e.amoah', '024 555 0106', ['Literacy', 'Numeracy'], '2018-01-08', true],
  ['t07', 'Mr. Kwame Addo', 'Teacher', 'k.addo', '024 555 0107', ['English', 'Mathematics'], '2016-09-05', true],
  ['t08', 'Mrs. Yaa Ofori', 'Teacher', 'y.ofori', '024 555 0108', ['English', 'Mathematics'], '2011-09-05', true],
  ['t09', 'Mr. Kofi Agyeman', 'Teacher', 'k.agyeman', '024 555 0109', ['Science', 'Computing'], '2020-09-07', true],
  ['t10', 'Ms. Ama Sarpong', 'Teacher', 'a.sarpong', '024 555 0110', ['English', 'Creative Arts'], '2014-09-01', true],
  ['t11', 'Mr. Yaw Tetteh', 'Teacher', 'y.tetteh', '024 555 0111', ['Mathematics', 'Science'], '2013-01-07', true],
  ['t12', 'Mrs. Afua Quaye', 'Teacher', 'a.quaye', '024 555 0112', ['Our World Our People', 'RME'], '2010-09-06', true],
  ['t13', 'Mr. Kwabena Nkrumah', 'Teacher', 'k.nkrumah', '024 555 0113', ['Mathematics'], '2009-09-07', true],
  ['t14', 'Mr. Emmanuel Osei', 'Teacher', 'e.osei', '024 555 0114', ['Integrated Science'], '2015-09-07', true],
  ['t15', 'Mrs. Grace Antwi', 'Teacher', 'g.antwi', '024 555 0115', ['English Language'], '2008-09-01', true],
  ['t16', 'Mr. Samuel Lartey', 'Teacher', 's.lartey', '024 555 0116', ['Computing', 'Career Technology'], '2021-09-06', true],
  ['t17', 'Ms. Linda Acheampong', 'Teacher', 'l.acheampong', '024 555 0117', ['French', 'Ghanaian Language'], '2022-01-10', false],
  ['t18', 'Mr. Isaac Annan', 'Administrator', 'i.annan', '024 555 0118', [], '2012-03-01', true],
  ['t19', 'Mrs. Rita Boadu', 'Accountant', 'r.boadu', '024 555 0119', [], '2016-05-02', true],
  ['t20', 'Mr. Daniel Kumi', 'Support', 'd.kumi', '024 555 0120', [], '2018-02-05', true],
];

const CLASSES: [code: string, name: string, level: SchoolLevel, teacher: string, room: string, capacity: number][] = [
  ['creche', 'Crèche', 'creche_nursery', 't02', 'Block A · 1', 15],
  ['n1', 'Nursery 1', 'creche_nursery', 't03', 'Block A · 2', 20],
  ['n2', 'Nursery 2', 'creche_nursery', 't04', 'Block A · 3', 20],
  ['kg1', 'KG 1', 'kindergarten', 't05', 'Block A · 4', 25],
  ['kg2', 'KG 2', 'kindergarten', 't06', 'Block A · 5', 25],
  ['b1', 'Basic 1', 'primary', 't07', 'Block B · 1', 30],
  ['b2', 'Basic 2', 'primary', 't08', 'Block B · 2', 30],
  ['b3', 'Basic 3', 'primary', 't09', 'Block B · 3', 30],
  ['b4', 'Basic 4', 'primary', 't10', 'Block B · 4', 30],
  ['b5', 'Basic 5', 'primary', 't11', 'Block B · 5', 30],
  ['b6', 'Basic 6', 'primary', 't12', 'Block B · 6', 30],
  ['jhs1', 'JHS 1', 'jhs', 't13', 'Block C · 1', 35],
  ['jhs2', 'JHS 2', 'jhs', 't14', 'Block C · 2', 35],
  ['jhs3', 'JHS 3', 'jhs', 't15', 'Block C · 3', 35],
];
const FEES_CEDIS: Record<SchoolLevel, number> = { creche_nursery: 1800, kindergarten: 2100, primary: 2600, jhs: 3200 };
const JHS_TEACHERS: Record<string, string> = { eng: 't15', math: 't13', sci: 't14', soc: 't12', comp: 't16', rme: 't12', cad: 't10', fre: 't17' };

const FIRST = {
  male: ['Kwame', 'Kofi', 'Kwabena', 'Yaw', 'Kwaku', 'Kojo', 'Nana', 'Elikem', 'Selorm', 'Nii', 'Fiifi', 'Jeffrey', 'Daniel', 'Caleb'],
  female: ['Ama', 'Akosua', 'Abena', 'Adwoa', 'Efua', 'Yaa', 'Afia', 'Esi', 'Dzifa', 'Naa', 'Maame', 'Priscilla', 'Nhyira', 'Elorm'],
};
const LAST = ['Mensah', 'Owusu', 'Asante', 'Boateng', 'Osei', 'Agyeman', 'Darko', 'Addo', 'Tetteh', 'Quaye', 'Ofori', 'Amoah', 'Sarpong', 'Lartey', 'Annan', 'Adjei', 'Frimpong', 'Kumi', 'Ansah', 'Bekoe'];
const TITLES = ['Mr.', 'Mrs.', 'Dr.', 'Ms.'];
const FEE_CYCLE = ['paid', 'paid', 'part', 'paid', 'owing', 'paid', 'part'] as const;
const BIRTH_YEAR: Record<string, number> = { creche: 2024, n1: 2023, n2: 2022, kg1: 2021, kg2: 2020, b1: 2019, b2: 2018, b3: 2017, b4: 2016, b5: 2015, b6: 2014, jhs1: 2013, jhs2: 2012, jhs3: 2011 };

const ENQUIRIES: (typeof t.enquiries.$inferInsert)[] = [
  { type: 'admission', name: 'Mrs. Abigail Nartey', email: 'abigail.n@example.com', phone: '024 811 2034', detail: 'KG · Second Term, 2026/2027', message: 'We are relocating to North Legon in January and would like a place for our daughter in KG 1.', receivedAt: new Date('2026-12-04T09:12:00Z'), status: 'new' },
  { type: 'school_visit', name: 'Mr. Prince Ankrah', phone: '020 554 9012', detail: 'Tue 8 Dec 2026, 10:00', message: 'Would like to see the JHS block and the computer lab.', receivedAt: new Date('2026-12-04T07:40:00Z'), status: 'new' },
  { type: 'digital_skills', name: 'Ms. Doris Amponsah', email: 'doris.amp@example.com', detail: 'Workforce · Office productivity', receivedAt: new Date('2026-12-03T16:05:00Z'), status: 'new' },
  { type: 'admission', name: 'Dr. Richard Ocran', email: 'r.ocran@example.com', phone: '054 230 7781', detail: 'JHS · First Term, 2027/2028', message: 'Son currently in Basic 6 elsewhere. Please share the entrance assessment dates.', receivedAt: new Date('2026-12-03T11:22:00Z'), status: 'new' },
  { type: 'admission', name: 'Mrs. Patience Dogbe', phone: '027 662 1180', detail: 'Nursery · Second Term, 2026/2027', receivedAt: new Date('2026-12-02T14:48:00Z'), status: 'contacted' },
  { type: 'school_visit', name: 'Mr. & Mrs. Badu', email: 'badu.family@example.com', detail: 'Fri 4 Dec 2026, 09:30', receivedAt: new Date('2026-12-01T10:15:00Z'), status: 'visit_booked' },
  { type: 'admission', name: 'Ms. Joyce Appiah', email: 'joyce.appiah@example.com', phone: '055 901 4423', detail: 'Primary · Second Term, 2026/2027', message: 'Twins, entering Basic 3.', receivedAt: new Date('2026-11-28T08:30:00Z'), status: 'offered' },
  { type: 'digital_skills', name: 'Mr. Edem Kpodo', phone: '024 109 8873', detail: 'JHS Student · Coding for beginners', receivedAt: new Date('2026-11-27T17:02:00Z'), status: 'contacted' },
  { type: 'admission', name: 'Mrs. Gifty Larbi', email: 'gifty.l@example.com', detail: 'Kindergarten · First Term, 2026/2027', receivedAt: new Date('2026-11-20T12:10:00Z'), status: 'closed' },
];

const ANNOUNCEMENTS: [title: string, body: string, audience: (typeof t.audience.enumValues)[number], author: string, publishedAt: string | null, pinned: boolean][] = [
  ['Examinations continue 7 – 11 December', 'End of First Term examinations continue from Monday 7 to Friday 11 December. Learners should arrive on time with their stationery.', 'everyone', 't01', '2026-12-01T08:00:00Z', true],
  ['Carols Day and vacation', 'Carols Day takes place in the week of 14 December and the term ends on Thursday 17 December. The reopening date will be shared before the holidays.', 'parents', 't18', '2026-11-28T10:30:00Z', false],
  ['BECE mock registration', "JHS 3 parents: please confirm your ward's details for the mock BECE with the class teacher by 12 December.", 'jhs', 't15', '2026-11-25T13:00:00Z', false],
  ['Staff meeting: report cards', 'All class teachers to submit term results by Monday 14 December for report card printing.', 'staff', 't01', '2026-11-24T15:45:00Z', false],
  ['Second term fee schedule', 'Draft: fees for the Second Term and payment options.', 'parents', 't19', null, false],
];

const EVENTS: [date: string, end: string | null, title: string, description: string | null, kind: (typeof t.calendarKind.enumValues)[number], isPublic: boolean][] = [
  ['2026-09-28', '2026-10-02', 'Aerobics', 'Whole-school aerobics during week 4.', 'event', true],
  ['2026-10-05', '2026-10-09', 'Quiz', 'Quiz competition during week 5.', 'event', true],
  ['2026-10-29', '2026-10-30', 'Mid-term break', 'No school on Thursday and Friday of week 8.', 'holiday', true],
  ['2026-11-09', '2026-11-13', 'Aerobics and indoor games', 'Activities during week 10.', 'event', true],
  ['2026-11-16', '2026-11-20', 'Quiz', 'Quiz competition during week 11.', 'event', true],
  ['2026-11-23', '2026-11-27', 'Pick & Act', 'Pick & Act during week 12.', 'event', true],
  ['2026-11-30', '2026-12-11', 'End-of-term examinations', 'Revision, then examinations.', 'academic', true],
  ['2026-12-14', '2026-12-17', 'Carols Day and vacation', 'The term closes with Carols Day.', 'event', true],
  ['2026-12-14', null, 'Results due from class teachers', null, 'meeting', false],
  ['2026-12-17', null, 'Term ends: vacation', null, 'holiday', false],
];

const NEWS: (Omit<typeof t.newsPosts.$inferInsert, 'authorId'> & { author: string })[] = [
  { title: 'Pick & Act brings stories to life', slug: 'pick-and-act-brings-stories-to-life', category: 'events', excerpt: "Learners from every level took to the stage for this term's Pick & Act, performing short pieces chosen on the day.", body: "Learners from every level took to the stage for this term's Pick & Act.\n\nEach class picked a theme on the morning and had a short time to prepare a performance. Parents who attended saw confident speaking, teamwork and plenty of laughter.\n\nThank you to the teachers who coached each class.", coverPath: '/media/cultural-dance.jpg', status: 'published', publishAt: new Date('2026-11-28T09:00:00Z'), featured: true, author: 't18' },
  { title: 'Quiz winners for the term', slug: 'quiz-winners-for-the-term', category: 'achievements', excerpt: "Congratulations to the houses and classes who came out on top in this term's quiz competitions.", body: 'Two rounds of quiz competitions took place this term, in weeks 5 and 11.\n\n[Add the winning classes or houses and the subjects covered.]', coverPath: '/media/pupil-science-book.jpg', status: 'published', publishAt: new Date('2026-11-21T10:00:00Z'), featured: true, author: 't01' },
  { title: 'New coding sessions in the ICT lab', slug: 'new-coding-sessions-in-the-ict-lab', category: 'digital_skills', excerpt: 'Our Digital Skills programme adds beginner coding sessions for JHS learners next term.', body: 'From next term, JHS learners can join beginner coding sessions in the ICT lab.\n\nSessions are part of our supplementary Digital Skills and Cybersecurity programme. Fees and timetables are available on request.', coverPath: '/media/ict-lab.jpg', status: 'scheduled', publishAt: new Date('2026-12-10T08:00:00Z'), featured: false, author: 't16' },
];

const PLANS: [teacher: string, cls: string, subject: string, week: number, topic: string, objectives: string, activities: string, resources: string, assessment: string, status: (typeof t.lessonPlanStatus.enumValues)[number], feedback: string | null][] = [
  ['t13', 'jhs1', 'math', 13, 'Ratio and proportion', 'Learners can express two quantities as a ratio in simplest form and solve direct proportion problems.', 'Starter: sharing sweets in a ratio. Group work with recipe cards. Worked examples on the board.', 'Recipe cards, counters, textbook pp. 84–88.', 'Exit ticket: three ratio questions.', 'approved', 'Good use of practical examples.'],
  ['t13', 'jhs3', 'math', 13, 'BECE revision: algebraic expressions', 'Learners simplify and expand algebraic expressions and factorise simple quadratics.', 'Past question walkthrough, pair practice, timed mini-test.', 'BECE past questions 2019–2024.', 'Mini-test marked in class.', 'returned', 'Please add the specific past questions you will use and the timing for the mini-test.'],
  ['t13', 'jhs2', 'math', 14, 'Revision for end-of-term examination', "Learners review the term's topics: sets, integers and linear equations.", 'Topic carousel, question bank in groups, individual practice.', 'Question bank handout.', 'Practice paper.', 'submitted', null],
  ['t14', 'jhs1', 'sci', 14, 'Separating mixtures', 'Learners describe filtration, evaporation and decantation and choose a method for a given mixture.', 'Demonstration with sand, salt and water. Groups separate a mixture and record each step.', 'Beakers, filter paper, sand, salt, Bunsen burner.', 'Group lab sheet and two short questions.', 'submitted', null],
  ['t07', 'b1', 'eng', 14, 'Reading: two-letter blends', 'Learners read and write words with bl, cl, fl and pl blends.', 'Phonics song, flash cards, matching game in pairs, guided reading.', 'Flash cards, reader pp. 22–25.', 'Read ten blend words aloud to the teacher.', 'submitted', null],
  ['t11', 'b5', 'math', 14, 'Fractions of a quantity', 'Learners find a fraction of a whole number and solve word problems.', 'Sharing activity with bottle tops, worked examples, word problems in groups.', 'Bottle tops, textbook pp. 61–64.', 'Five-question exercise.', 'approved', 'Clear and practical.'],
  ['t16', 'jhs2', 'comp', 14, 'Spreadsheets: formulas', 'Learners use SUM and AVERAGE and copy formulas down a column.', 'Teacher demo on the projector, then a class marks sheet in the lab.', 'Computer lab, sample marks file.', 'Learners submit their completed sheet.', 'submitted', null],
];

// The maths teacher's week (staff portal sample) so JHS timetables line up with it.
const MATHS_PLAN: Record<string, [number, string][]> = {
  mon: [[1, 'jhs1'], [3, 'jhs2'], [6, 'jhs3']],
  tue: [[2, 'jhs3'], [4, 'jhs1'], [5, 'jhs2']],
  wed: [[1, 'jhs2'], [3, 'jhs1'], [7, 'jhs3']],
  thu: [[2, 'jhs1'], [4, 'jhs3'], [6, 'jhs2']],
  fri: [[1, 'jhs3'], [3, 'jhs1'], [5, 'jhs2']],
};
const ROTATION = ['eng', 'sci', 'soc', 'comp', 'eng', 'rme', 'cad', 'sci', 'fre', 'soc', 'eng', 'comp', 'math'];
const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri'] as const;

// ---------------------------------------------------------------------------------------------

async function wipe(db: Database) {
  // School data only; reference data from the migration (settings, grade bands, periods, subjects,
  // role permissions) stays.
  await db.execute(sql`
    truncate table audit_log, notifications, message_recipients, messages, announcements, submission_files,
      submission_answers, submissions, assessment_files, assessment_questions, assessments, weekly_note_files,
      weekly_notes, lesson_plans, news_posts, calendar_events, files, payments, student_term_fees, report_cards,
      results, attendance_records, timetable_slots, enquiry_notes, enquiries, student_guardians, guardians,
      student_class_history, students, class_subjects, classes, password_resets, sessions, staff, users,
      fee_schedules, terms, academic_years
    restart identity cascade
  `);
  await db.execute(sql`select setval('receipt_number_seq', 4100, false)`);
}

async function main() {
  guard();
  const { db, pool } = createDb(url, { max: 4 });
  try {
    const [{ n }] = await db.select({ n: count() }).from(t.students);
    if (n > 0 && !reset) throw new Error('The database already has students. Run with --reset to wipe and reseed it.');
    if (reset) await wipe(db);

    const passwordHash = process.env.SEED_PASSWORD ? await hashPassword(process.env.SEED_PASSWORD) : null;
    const now = new Date();

    // Academic year and terms
    const [year] = await db.insert(t.academicYears).values({ name: '2026/2027', startsOn: '2026-09-08', endsOn: '2027-07-30', isCurrent: true }).returning();
    const [term] = await db
      .insert(t.terms)
      .values([
        { academicYearId: year.id, name: 'first', startsOn: '2026-09-08', endsOn: '2026-12-17', isCurrent: true },
        { academicYearId: year.id, name: 'second' },
        { academicYearId: year.id, name: 'third' },
      ])
      .returning();
    await db.insert(t.feeSchedules).values(Object.entries(FEES_CEDIS).map(([level, cedis]) => ({ termId: term.id, level: level as SchoolLevel, amountPesewas: cedis * 100 })));

    // Staff and their accounts
    const staffId: Record<string, string> = {};
    const staffUser: Record<string, string> = {};
    for (const [code, name, role, emailUser, phone, specialisms, joined, active] of STAFF) {
      const email = `${emailUser}@childtimeprep.edu.gh`;
      const [user] = await db
        .insert(t.users)
        .values({ role: ROLE[role], email, passwordHash, status: passwordHash ? (active ? 'active' : 'paused') : 'invited' })
        .returning({ id: t.users.id });
      const [title, ...rest] = name.split(' ');
      const [member] = await db
        .insert(t.staff)
        .values({ userId: user.id, staffNo: code, title, fullName: rest.join(' '), role: ROLE[role], email, phone, specialisms, joinedOn: joined, active, pausedReason: active ? null : 'On leave' })
        .returning({ id: t.staff.id });
      staffId[code] = member.id;
      staffUser[code] = user.id;
    }

    // Classes and subject teachers
    const subjectRows = await db.select().from(t.subjects);
    const subjectId = Object.fromEntries(subjectRows.map((s) => [s.code, s.id]));
    const classId: Record<string, string> = {};
    for (const [i, [code, name, level, teacher, room, capacity]] of CLASSES.entries()) {
      const [c] = await db.insert(t.classes).values({ code, name, level, room, capacity, classTeacherId: staffId[teacher], sortOrder: i }).returning({ id: t.classes.id });
      classId[code] = c.id;
      await db.insert(t.classSubjects).values(
        subjectRows.map((s) => ({ classId: c.id, subjectId: s.id, teacherId: staffId[level === 'jhs' ? JHS_TEACHERS[s.code] : teacher] })),
      );
    }

    // Learners and guardians (same generator as the web sample data)
    const studentRows: { id: string; classCode: string; fee: (typeof FEE_CYCLE)[number]; attendance: number; i: number }[] = [];
    for (const [c, [code]] of CLASSES.entries()) {
      for (let i = 0; i < 5 + (c % 3); i++) {
        const n = c * 7 + i;
        const gender = n % 2 === 0 ? 'female' : 'male';
        const last = LAST[(n * 3 + c) % LAST.length];
        const month = String((n % 12) + 1).padStart(2, '0');
        const day = String((n % 27) + 1).padStart(2, '0');
        const withdrawn = n === 11;
        const [s] = await db
          .insert(t.students)
          .values({
            admissionNo: `CT${1000 + n}`,
            firstName: FIRST[gender][(n * 5) % FIRST[gender].length],
            lastName: last,
            gender,
            dateOfBirth: `${BIRTH_YEAR[code]}-${month}-${day}`,
            classId: classId[code],
            status: withdrawn ? 'withdrawn' : 'active',
            leftOn: withdrawn ? '2026-10-16' : null,
            statusNote: withdrawn ? 'Family relocated to Kumasi' : null,
            admittedOn: `${2026 - (c % 6)}-09-0${(n % 7) + 1}`,
          })
          .returning({ id: t.students.id });
        const [g] = await db
          .insert(t.guardians)
          .values({ title: TITLES[n % 4], fullName: last, phone: `0${[24, 20, 54, 55, 27][n % 5]} ${String(300 + n).padStart(3, '0')} ${String(1000 + n * 37).slice(-4)}` })
          .returning({ id: t.guardians.id });
        await db.insert(t.studentGuardians).values({ studentId: s.id, guardianId: g.id, isPrimary: true });
        await db.insert(t.studentClassHistory).values({ studentId: s.id, academicYearId: year.id, classId: classId[code], movedOn: '2026-09-08' });
        if (!withdrawn) studentRows.push({ id: s.id, classCode: code, fee: FEE_CYCLE[n % FEE_CYCLE.length], attendance: 82 + ((n * 7) % 18), i: n });
      }
    }

    // Fees: bill everyone, then payments for paid (full) and part-paid (half) accounts
    await ensureTermFees(db, term.id);
    let p = 0;
    for (const s of studentRows.filter((r) => r.fee !== 'owing')) {
      const level = CLASSES.find((c) => c[0] === s.classCode)![2];
      const full = FEES_CEDIS[level] * 100;
      const [{ next }] = (await db.execute<{ next: string }>(sql`select nextval('receipt_number_seq') as next`)).rows;
      await db.insert(t.payments).values({
        receiptNo: `RCT-26-${next}`,
        studentId: s.id,
        termId: term.id,
        amountPesewas: s.fee === 'paid' ? full : Math.round(full / 2),
        method: (['mobile_money', 'bank_transfer', 'cash'] as const)[p % 3],
        transactionRef: p % 3 === 2 ? null : `TX${700000 + p * 131}`,
        paidOn: `2026-${p < 30 ? '09' : '10'}-${String((p % 26) + 2).padStart(2, '0')}`,
        recordedBy: staffId.t19,
      });
      p++;
    }

    // Timetable for every class. Each lesson gets its subject teacher unless that teacher is
    // already booked in the period (the sample rotation is not clash-free), in which case it is
    // left without a teacher, as the timetable screen would show it.
    const subjectTeacher = new Map(
      (await db.select().from(t.classSubjects)).map((cs) => [`${cs.classId}:${cs.subjectId}`, cs.teacherId]),
    );
    const booked = new Set<string>();
    for (const [code, , level] of CLASSES) {
      const offset = code.split('').reduce((a, ch) => a + ch.charCodeAt(0), 0);
      const slots = DAYS.flatMap((day, d) =>
        [1, 2, 3, 4, 5, 6, 7].map((period) => {
          const maths = MATHS_PLAN[day].some(([pp, c]) => pp === period && c === code);
          const rotated = ROTATION[(offset + d * 7 + period) % ROTATION.length];
          const subj = maths ? 'math' : level !== 'jhs' && period === 1 ? 'math' : level === 'jhs' && rotated === 'math' ? 'eng' : rotated;
          let teacherId = subjectTeacher.get(`${classId[code]}:${subjectId[subj]}`) ?? null;
          if (teacherId && booked.has(`${teacherId}:${day}:${period}`)) teacherId = null;
          if (teacherId) booked.add(`${teacherId}:${day}:${period}`);
          return { termId: term.id, classId: classId[code], day, period, subjectId: subjectId[subj], teacherId };
        }),
      );
      await db.insert(t.timetableSlots).values(slots);
    }

    // Attendance: the last 10 school days up to yesterday, mostly present
    const days: string[] = [];
    for (let d = new Date(now); days.length < 10; ) {
      d = new Date(d.getTime() - 86_400_000);
      if (d.getUTCDay() !== 0 && d.getUTCDay() !== 6) days.push(d.toISOString().slice(0, 10));
    }
    const marks: (typeof t.attendanceRecords.$inferInsert)[] = [];
    for (const s of studentRows) {
      days.forEach((date, k) => {
        const r = (s.i * 31 + k * 17) % 100;
        const absentBelow = 100 - s.attendance;
        marks.push({
          studentId: s.id,
          date,
          classId: classId[s.classCode],
          termId: term.id,
          mark: r < absentBelow ? (r % 3 === 0 ? 'excused' : 'absent') : r < absentBelow + 4 ? 'late' : 'present',
          recordedBy: staffId[CLASSES.find((c) => c[0] === s.classCode)![3]],
        });
      });
    }
    for (let i = 0; i < marks.length; i += 500) await db.insert(t.attendanceRecords).values(marks.slice(i, i + 500));

    // Results: same seeded scores as the web sample, for every class and subject
    const results: (typeof t.results.$inferInsert)[] = [];
    for (const [code] of CLASSES) {
      const roll = studentRows.filter((s) => s.classCode === code);
      for (const s of subjectRows) {
        const seed = (code + s.code).split('').reduce((a, ch) => a + ch.charCodeAt(0), 0);
        roll.forEach((st, i) =>
          results.push({
            studentId: st.id,
            subjectId: s.id,
            termId: term.id,
            classId: classId[code],
            classScore: 14 + ((seed + i * 11) % 16),
            examScore: 30 + ((seed * 3 + i * 17) % 40),
            enteredBy: staffId[code.startsWith('jhs') ? JHS_TEACHERS[s.code] : CLASSES.find((c) => c[0] === code)![3]],
          }),
        );
      }
    }
    for (let i = 0; i < results.length; i += 500) await db.insert(t.results).values(results.slice(i, i + 500));

    // Lesson plans
    for (const [teacher, cls, subj, week, topic, objectives, activities, resources, assessment, status, feedback] of PLANS) {
      await db.insert(t.lessonPlans).values({
        teacherId: staffId[teacher],
        classId: classId[cls],
        subjectId: subjectId[subj],
        termId: term.id,
        week,
        topic,
        objectives,
        activities,
        resources,
        assessment,
        status,
        feedback,
        submittedAt: new Date(`2026-12-0${week === 13 ? 1 : 4}T12:00:00Z`),
        reviewedBy: status === 'approved' || status === 'returned' ? staffId.t01 : null,
        reviewedAt: status === 'approved' || status === 'returned' ? new Date('2026-12-02T10:00:00Z') : null,
      });
    }

    // Admissions, announcements, calendar, news
    await db.insert(t.enquiries).values(ENQUIRIES);
    await db.insert(t.announcements).values(
      ANNOUNCEMENTS.map(([title, body, audience, author, publishedAt, pinned]) => ({ title, body, audience, authorId: staffId[author], publishedAt: publishedAt ? new Date(publishedAt) : null, pinned })),
    );
    await db.insert(t.calendarEvents).values(EVENTS.map(([date, endDate, title, description, kind, isPublic]) => ({ termId: term.id, date, endDate, title, description, kind, isPublic })));
    await db.insert(t.newsPosts).values(NEWS.map(({ author, ...post }) => ({ ...post, authorId: staffId[author] })));

    // A few items in the admin bell
    await db.insert(t.notifications).values([
      { userId: staffUser.t18, title: 'New admission enquiry', detail: 'Mrs. Abigail Nartey · KG, Second Term', href: '/admin/admissions' },
      { userId: staffUser.t18, title: 'School visit request', detail: 'Mr. Prince Ankrah · Tue 8 Dec, 10:00', href: '/admin/admissions' },
      { userId: staffUser.t01, title: 'Lesson plans waiting', detail: '4 plans to review for week 14', href: '/admin/lesson-plans' },
    ]);

    const [{ s }] = await db.select({ s: count() }).from(t.students);
    console.log(`Seeded: ${STAFF.length} staff, ${CLASSES.length} classes, ${s} learners, ${p} payments, ${marks.length} register marks, ${results.length} results.`);
    console.log(passwordHash ? 'Staff can sign in with their email and SEED_PASSWORD.' : 'SEED_PASSWORD was not set: staff accounts are "invited" and cannot sign in yet.');
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
