# Backend plan: Neon Postgres + Drizzle + NestJS

Draft, December 2026. This plan is drawn from the portal screens built in `apps/web`. Those
screens currently run on sample data in `apps/web/src/utils/*-data.ts`:

- the admin portal (`/admin`)
- the staff portal (`/staff`)
- the student portal (`/student`)

This plan replaces that sample data with a real database and API.

Files that go with this plan:

| File | What it is |
|---|---|
| `docs/database/schema.sql` | The full PostgreSQL schema: tables, indexes, views and reference data. Read this to review the design. |
| `apps/api/src/db/schema.ts` | The same schema written for Drizzle. This is the source of truth; migrations are generated from it. |
| `docs/backend-plan.md` | This file. |

## Status (7 December 2026)

**The admin API is built** in `apps/api` (steps 1–9 of section 10 for the admin side), against the
schema in `apps/api/src/db`. Each endpoint has been run against the seeded database: 119 checks,
including permission refusals, validation errors and the teacher-clash 409. The web screens
still read sample data; switching them to the API is the next step. Not built yet:

- the staff and student portal endpoints (`/me/...`)
- file uploads (needs a storage choice)
- the background jobs in section 8
- a real SMS or email provider: `OutboxService` logs messages and marks them sent

See section 12 for how to run it locally.

The three portals share one database. The admin portal manages most of it. Lesson plans, weekly
notes, assignments and tests are written in the staff portal and read in the student portal.
Those tables are included here so the schema only has to be designed once.

---

## 1. How the pieces fit

```
Browser ──► Next.js (apps/web)            ── server components fetch from the API
              │  /admin /staff /student
              ▼
           NestJS API (apps/api)           ── auth, permissions, validation, business rules
              │  Drizzle ORM
              ▼
           Neon Postgres                   ── one project; branches for dev / preview / prod
              │
   object storage (photos, attachments)    ── files table keeps only the key, not the bytes
   SMS gateway + email provider           ── Messages, fee reminders, absence alerts
```

- **Only the API talks to the database.** Next.js never holds the database URL. Its pages call the
  API, both from the server and from the browser.
- **Each app keeps its own types** in its own `types` folder: `apps/api/src/types/` and
  `apps/web/src/types/` (the API's request and response shapes are in `apps/web/src/types/api/`).
  There is no shared types package, so when an API response changes, update the matching web type.
- **The database code lives only in the API**, in `apps/api`: the schema in `src/db`, the
  migrations in `drizzle/`, and later the seed. Drizzle is a backend dependency; the web app never
  imports it.

---

## 2. Screen → data → endpoint map

Every admin screen, what it reads and changes, and the API calls it needs. The base path is
`/api/v1`. Unless a row says otherwise, endpoints require a staff session with the permission in
the last column.

As built, the paths sit under these prefixes:

| Endpoints | Path | Example |
|---|---|---|
| Admin endpoints in the tables below | `/api/v1/admin` | `GET /api/v1/admin/students` |
| Sign-in | `/api/v1/auth` | `login`, `logout`, `me`, `forgot-password`, `set-password` |
| The bell | `/api/v1/notifications` | |
| Public website | `/api/v1/public` | `school`, `news`, `news/:slug`, `events`, `enquiries` |
| Health check | `/health` | outside the prefix |

Changes from the tables below:

- **Students:** `PATCH /students/:id` covers editing, moving class (it writes the class history), withdrawing or graduating, and updating the primary guardian. There are no separate `/move`, `/withdraw` or `/guardians` routes.
- **Added:**
  - `GET /reference`: subjects, classes, periods, grade bands, staff and the current term, in one call for dropdowns.
  - `GET /attendance/overview?date`: which registers are taken.
  - `PATCH /fees/students/:id`: a learner's term amount and discount note.
  - `POST /announcements/:id/unpublish`
  - `GET /lesson-plans/:id`
  - `GET /enquiries/:id`
  - `PATCH /terms/:id`
  - Accounts: `POST /accounts/:id/send-link`, `PATCH /accounts/:id` (pause or restore parent and learner accounts), `PUT /accounts/student/:studentId` (learner login, admission number plus password) and `POST /accounts/guardian/:guardianId`.
- **Report cards:** `PATCH /report-cards/:studentId` takes `termId` in the body. Releasing report cards locks that class's results.

### People

| Screen (route) | Tables | Endpoints | Permission |
|---|---|---|---|
| Dashboard `/admin` | students, staff, classes, payments, student_fee_balances, student_term_attendance, enquiries, calendar_events | `GET /dashboard` (one call that returns all the counts and lists) | any staff |
| Students `/admin/students` (filters, paging, add, CSV export) | students, classes, student_guardians, guardians, student_fee_balances, student_term_attendance | `GET /students?classId&status&feeStatus&q&page` · `POST /students` · `GET /students/export.csv` | students |
| Student page `/admin/students/[id]` | above + results, payments | `GET /students/:id` (profile, guardian, attendance, term average, balance, results, payments) | students |
| Edit student `/admin/students/[id]/edit` | students, guardians, student_guardians, student_class_history | `PATCH /students/:id` · `PUT /students/:id/guardians` · `POST /students/:id/move` (class change, writes history) · `POST /students/:id/withdraw` | students |
| Report card `/admin/students/[id]/report` | result_positions, report_cards, student_term_attendance, class_subjects | `GET /students/:id/report-card?termId` · `PATCH /report-cards/:studentId/:termId` (remarks) · `POST /report-cards/release` | results |
| Staff `/admin/staff` | staff, classes, class_subjects | `GET /staff?role&q` · `POST /staff` (creates a user and emails an invite) | staff |
| Staff profile `/admin/staff/[id]` | staff, users, classes, timetable_slots, lesson_plans | `GET /staff/:id` · `PATCH /staff/:id` · `POST /staff/:id/pause` · `POST /staff/:id/restore` · `POST /staff/:id/reset-password` | staff |
| Admissions `/admin/admissions` | enquiries, enquiry_notes | `GET /enquiries?type&status&q` · `PATCH /enquiries/:id` (status) · `POST /enquiries/:id/notes` · `POST /enquiries/:id/enrol` (creates the student and links it) | students |
| Website enquiry forms (public) | enquiries | `POST /public/enquiries`, with no login, a rate limit and a spam check | public |

### Academics

| Screen (route) | Tables | Endpoints | Permission |
|---|---|---|---|
| Classes `/admin/classes` | classes, students, staff | `GET /classes` (with size, girls and boys counts, teacher) · `POST /classes` | students |
| Class page `/admin/classes/[id]` | classes, students, class_subjects, timetable_slots, student_fee_balances, student_term_attendance | `GET /classes/:id` · `PATCH /classes/:id` · `PUT /classes/:id/subjects` (subject teachers) | students |
| Timetable `/admin/timetable` | timetable_slots, periods, class_subjects | `GET /timetable?classId&termId` · `PUT /timetable/:classId` (saves the whole week in one go; a teacher clash returns 409) · `GET /timetable/teacher/:staffId` | students |
| Attendance `/admin/attendance` | attendance_records, students | `GET /attendance?classId&date` · `PUT /attendance` (body: classId, date, marks[]), an upsert of the whole register in one transaction | attendance |
| Results `/admin/results` | results, result_positions, grade_bands | `GET /results?classId&subjectId&termId` · `PUT /results` (body: classId, subjectId, rows[]), an upsert | results |
| Lesson plans `/admin/lesson-plans` | lesson_plans, staff | `GET /lesson-plans?status&teacherId&q` · `POST /lesson-plans/:id/approve` · `POST /lesson-plans/:id/return` (comment required) | lesson_plan_approval |

### Office

| Screen (route) | Tables | Endpoints | Permission |
|---|---|---|---|
| Fees `/admin/fees` | student_fee_balances, payments, fee_schedules, students | `GET /fees/summary?termId` · `GET /fees/balances?classId&q` · `GET /payments?classId&q` · `POST /payments` · `PUT /fees/schedule` | fees |
| Receipt `/admin/fees/receipts/[id]` | payments, student_fee_balances | `GET /payments/:id` · `POST /payments/:id/void` (reason required, admin only) | fees |
| Messages `/admin/messages` and `/new` | messages, message_recipients, guardians, staff, student_fee_balances | `GET /messages?channel&q` · `GET /messages/:id` · `POST /messages/preview` (recipient count and SMS parts) · `POST /messages` (queues the send) | messages |
| Announcements `/admin/announcements` | announcements | `GET /announcements?status` · `POST` · `PATCH /:id` · `POST /:id/publish` · `DELETE /:id` (drafts only) | messages |
| Website news `/admin/news` and `/new` and `/[id]` | news_posts, files, calendar_events (is_public) | `GET /news` · `POST /news` · `PATCH /news/:id` · `DELETE /news/:id` · `GET/POST/PATCH/DELETE /calendar-events` · `GET /public/news` and `GET /public/news/:slug` (no login) | news |
| Settings `/admin/settings` | school_settings, academic_years, terms, role_permissions, users | `GET/PATCH /settings` · `GET/POST /academic-years` · `POST /terms/:id/make-current` · `GET/PUT /roles/:role/permissions` · `GET /accounts` · `POST /accounts/invite-parents` | settings |
| Top bar search | students, staff, classes, payments, enquiries | `GET /search?q`. One query per entity, capped at 20 each and run in parallel. | any staff |
| Notification bell (all portals) | notifications | `GET /notifications` · `POST /notifications/read-all` | signed in |
| File uploads (news covers, attachments) | files | `POST /files/upload-url` (returns a pre-signed upload URL) · `POST /files` (records the file after upload) | signed in |

### Staff and student portals

These use the same tables, but every query is limited to the signed-in person.

| Portal | Endpoints |
|---|---|
| Staff | `GET /me/classes` · `GET /me/timetable` · `GET/POST/PATCH /me/lesson-plans` · `POST /me/lesson-plans/:id/submit` · `GET/POST/PATCH /me/weekly-notes` · `GET/POST/PATCH /me/assessments` · `POST /me/assessments/:id/open` and `/close` (sets opens_at and closes_at) · `GET /me/assessments/:id/submissions` · `PATCH /submissions/:id` (mark) · `POST /me/assessments/:id/return-marks` |
| Student | `GET /me/work` (assessments plus my submission for each) · `POST /me/assessments/:id/start` (tests: sets started_at and due_at) · `PUT /me/assessments/:id/answers` (autosave) · `POST /me/assessments/:id/submit` · `GET /me/notes` · `GET /me/results` · `GET /me/timetable` |

The `answer_index` column of `assessment_questions` is **never** sent to a learner. The student
endpoints select only the columns they need.

---

## 3. Database design decisions

1. **The UI's labels and the database's values differ.** The database stores `part_paid` and
   `mobile_money`; the UI shows "Part paid" and "Mobile money". Map between them in one place,
   in the web app's services or in the API's response mappers.
2. **Money is stored as integer pesewas.** GH₵ 3,200 is stored as `320000`. The API returns
   pesewas and the web app formats them with `cedis()`. This avoids rounding errors and the
   strings Postgres returns for `numeric` columns.
3. **Fee balances are not stored.** `student_term_fees` holds what each learner owes, so discounts
   can be recorded per learner. `payments` holds what was paid. The `student_fee_balances` view
   works out the balance and Paid / Part paid / Owing. The sample data has a `feeStatus` field on
   the student; that field goes away.
4. **Receipts are never deleted.** A wrong receipt is voided with a reason, and voided receipts
   drop out of the balance. Receipt numbers come from `receipt_number_seq`, so two people
   recording payments at the same moment cannot get the same number.
5. **Assessment status is computed, not stored.** Draft, Scheduled, Open and Closed are worked out
   from `published`, `opens_at`, `closes_at` and the current time, exactly as in
   `learning-data.ts` (`assessmentStatus`). "Close now" sets `closes_at = now()`. "Reopen" sets a
   new `closes_at`.
6. **The current class is a column; past classes are history.** `students.class_id` holds the
   current class, which keeps the many list queries simple. `student_class_history` records each
   year's class. `attendance_records` and `results` also copy `class_id`, so old registers and
   old class positions stay correct after promotion.
7. **Class positions are computed, not stored.** The `result_positions` view ranks totals per class,
   subject and term. Learners with the same total share a position, as the UI already does.
8. **Grade bands are a table.** The Results screen asks the school to confirm its bands, so they
   can be changed without a release.
9. **Accounts and people are separate tables.** `users` holds sign-in details. `staff`, `students`
   and `guardians` link to it through a nullable `user_id`. People can therefore be recorded
   before they have an account, and an account can be paused without losing anyone's records.
10. **Files are not stored in Postgres.** Photos and attachments go to object storage. The `files`
    table keeps the storage key, name, type and size.
11. **Everything is audited.** Every create, update or delete through the API also writes a row to
    `audit_log` in the same transaction. This matters most for payments, results and student
    status.

---

## 4. Repository layout

As built:

```
apps/api/
  drizzle.config.ts            ← drizzle-kit settings (schema path, migrations folder, direct URL)
  drizzle/                     ← migrations (committed): 0000_init, 0001_views_and_reference_data
  scripts/
    db-health.mjs              ← connection check (pnpm db:health)
    local-db.mjs               ← local Postgres for development, no Docker (pnpm db:local)
  src/
    main.ts                    ← /api/v1 prefix, CORS for the web app, loads .env
    app.module.ts              ← global SessionGuard and error filter
    db/
      schema.ts                ← Drizzle tables and enums (source of truth)
      views.ts                 ← typed descriptions of the three SQL views
      client.ts                ← createDb(url) → { db, pool }
      seed.ts                  ← sample school (pnpm db:seed)
    database/                  ← global DatabaseService: .db, .ping()
    health/                    ← GET /health
    common/
      auth/crypto.ts           ← scrypt password hashes, session/invite tokens (stored hashed)
      auth/current-user.ts     ← @Public(), @AdminPortal(), @RequirePermission('fees'), @User()
      auth/session.guard.ts    ← cookie or Bearer token → user, role, permissions
      zod.pipe.ts              ← new ZodPipe(schema) for bodies and query strings
      errors.filter.ts         ← Postgres errors → 400/409 with plain messages
      school.service.ts        ← currentTerm()
      term-fees.ts             ← ensureTermFees(): bill learners from the fee schedule
      audit.service.ts, notifier.service.ts (adds to the bell), outbox.service.ts, format.ts
    types/                     ← every shared type, one file per area (auth, fees, students, …)
    modules/
      auth/                    ← login, logout, me, invites, password reset
      notifications/           ← the bell
      public/                  ← website: news, events, enquiry form (rate-limited, honeypot)
      admin.module.ts          ← imports the 15 area modules below
      admin/
        dashboard/             ← GET /dashboard, GET /search
        reference/
        students/              ← list, filters, CSV, detail, admit, edit/move/withdraw
        staff/                 ← invite, edit, pause, restore, reset password
        admissions/            ← enquiries, notes, enrol
        classes/               ← classes, subject teachers, archive
        timetable/             ← week editor with clash check
        attendance/            ← registers, overview
        results/               ← score sheets, report cards, release
        lesson-plans/          ← review: approve / return
        fees/                  ← summary, balances, payments, receipts, void, schedule
        messages/              ← audience, preview (SMS parts), send
        announcements/
        news/                  ← posts and calendar events
        settings/              ← school, years and terms, role permissions, accounts
```

Still to come: `me/` (staff and student portals), `files/`, `jobs/`.

Each area is a Nest module with four files, e.g. `admin/fees/fees.module.ts`, `fees.controller.ts`,
`fees.service.ts` and `fees.dto.ts` (Reference has no dto: it takes no input):

- **`*.module.ts`**: registers the controller and service, exports the service, and imports any other
  area's module it uses (Admissions and Classes use `StudentsModule`; Classes uses `TimetableModule`;
  Staff and Settings use `AuthModule`).

- **`*.controller.ts`**: the HTTP layer only. It validates the input, checks permissions and calls
  the service. No Drizzle or database access.
- **`*.service.ts`**: the rules. This is where Drizzle queries and transactions live.
- **`*.dto.ts`**: zod schemas for the request bodies and query strings. Types are inferred from
  them in `src/types/`.

---

## 5. Neon set-up

1. **Create one Neon project** for the school, in the region closest to Ghana (Europe, for
   example Frankfurt or London).
2. **Make one branch per environment:**

   | Branch | Used for |
   |---|---|
   | `main` | production |
   | `dev` | your local development, seeded with the sample data |
   | short-lived branches | each pull request or preview, branched from `dev` |

   A Neon branch is a quick copy-on-write copy, so a broken migration can be tried safely first.
3. **Each branch gives two connection strings:**
   - `DATABASE_URL`: the **pooled** string (the host contains `-pooler`). The API uses this one.
   - `DATABASE_URL_DIRECT`: the **direct** string. drizzle-kit uses this for migrations. Neon's
     Drizzle migration guide says to run migrations over a direct, non-pooled connection.
4. **Keep the strings in environment variables only.** For local work, put them in
   `apps/api/.env`, which is not committed. Commit only a `.env.example`
   with the variable names.

### Which driver

The API is a long-running Node server, not a serverless function. Use the standard `pg` driver
through Drizzle's `node-postgres` adapter, pointed at the pooled URL. It supports the multi-step
transactions this app needs, for example recording a payment together with its audit row, or
saving a whole register at once.

Neon's own `@neondatabase/serverless` driver is meant for serverless and edge hosts:

- `drizzle-orm/neon-http` is the HTTP mode. It suits single queries.
- `drizzle-orm/neon-serverless` is the WebSocket mode. Neon recommends it when you need
  transactions.

Only switch to the serverless driver if the API is ever deployed as serverless functions. The
schema and queries do not change; only `client.ts` does.

```ts
// apps/api/src/db/client.ts
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

export function createDb(url: string) {
  const pool = new Pool({ connectionString: url, max: 10 });
  return { db: drizzle(pool, { schema }), pool }; // column names are spelled out in schema.ts
}
export type Db = ReturnType<typeof createDb>["db"];
```

```ts
// apps/api/drizzle.config.ts
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL_DIRECT! }, // direct (non-pooled) for migrations
  strict: true,
});
```

### Migrations workflow

```bash
pnpm --filter api db:generate --name what_changed    # schema.ts → new SQL file in apps/api/drizzle/
pnpm --filter api exec drizzle-kit generate --custom --name …  # empty file for hand-written SQL
pnpm --filter api db:migrate                          # apply to the branch in DATABASE_URL_DIRECT
pnpm --filter api db:health                           # check the connection and what exists
```

1. The first custom migration runs `create extension citext;`.
2. A second custom migration creates the three views, copied from `schema.sql`.
3. Test every migration on a Neon branch before running it on `main`.
4. In CI, run `migrate` before deploying the API.

Pin the drizzle-orm and drizzle-kit versions. Drizzle is in the middle of a 1.x release, and the
relations API differs between versions, so check the installed version's docs before adding
`relations.ts`. The schema file only uses the core `pg-core` builders.

---

## 6. Wiring Drizzle into NestJS

**Built (December 2026):**

- **Everything is inside `apps/api`.** Drizzle is a backend-only dependency:
  - `src/db/schema.ts`, `src/db/views.ts`, `src/db/client.ts`
  - `drizzle.config.ts`
  - `drizzle/0000_init.sql` (the extension and all 43 tables)
  - `drizzle/0001_views_and_reference_data.sql`
  - `scripts/db-health.mjs`
- **`apps/api/src/database/`** has a global `DatabaseModule` exporting `DatabaseService`.
  Services use `this.database.db`. If `DATABASE_URL` is not set the API still starts, but any
  query fails with a clear error.
- **`GET /health`** reports whether the database is not configured, up (with latency) or down
  (HTTP 503).
- **`apps/api/src/main.ts`** loads `apps/api/.env` with Node's built-in loader.

```ts
// In any service:
constructor(private readonly database: DatabaseService) {}
const rows = await this.database.db.select().from(students).where(eq(students.classId, classId));
```

### Example: Fees › balances, with the class filter and search

```ts
// apps/api/src/modules/fees/fees.service.ts (excerpt)
import { and, eq, gt, ilike, or, sql } from "drizzle-orm";
import { classes, studentFeeBalances, students } from "../../db"; // studentFeeBalances: the SQL view (db/views.ts)

async balances(termId: string, opts: { classId?: string; q?: string }) {
  const q = opts.q?.trim();
  return this.database.db
    .select({
      studentId: students.id,
      admissionNo: students.admissionNo,
      name: sql<string>`${students.firstName} || ' ' || ${students.lastName}`,
      className: classes.name,
      duePesewas: studentFeeBalances.duePesewas,
      balancePesewas: studentFeeBalances.balancePesewas,
      feeStatus: studentFeeBalances.feeStatus,
    })
    .from(studentFeeBalances)
    .innerJoin(students, eq(students.id, studentFeeBalances.studentId))
    .leftJoin(classes, eq(classes.id, students.classId))
    .where(
      and(
        eq(studentFeeBalances.termId, termId),
        eq(students.status, "active"),
        gt(studentFeeBalances.balancePesewas, 0),
        opts.classId ? eq(students.classId, opts.classId) : undefined,
        q
          ? or(
              ilike(students.firstName, `%${q}%`),
              ilike(students.lastName, `%${q}%`),
              ilike(students.admissionNo, `%${q}%`),
            )
          : undefined,
      ),
    )
    .orderBy(sql`${studentFeeBalances.balancePesewas} desc`);
}
```

The Record payment learner picker calls the same endpoint without the `gt(balance, 0)` filter:
`GET /students?classId=…&q=…&fields=balance`.

### Example: Record payment in one transaction

```ts
async recordPayment(input: RecordPaymentDto, actor: CurrentUser) {
  return this.database.db.transaction(async (tx) => {
    const [{ n }] = await tx.execute<{ n: string }>(sql`select nextval('receipt_number_seq') as n`).then((r) => r.rows);
    const receiptNo = `RCT-${new Date().getFullYear() % 100}-${n}`;
    const [payment] = await tx
      .insert(payments)
      .values({ ...input, receiptNo, termId: actor.currentTermId, recordedBy: actor.staffId })
      .returning();
    await this.audit.record(tx, actor, "payment.record", "payments", payment.id, input);
    return payment; // the web app then opens /admin/fees/receipts/:id
  });
}
```

### Example: Save the attendance register (upsert the whole class)

```ts
await this.database.db.transaction(async (tx) => {
  await tx
    .insert(attendanceRecords)
    .values(marks.map((m) => ({ studentId: m.studentId, date, classId, termId, mark: m.mark, recordedBy: actor.staffId })))
    .onConflictDoUpdate({
      target: [attendanceRecords.studentId, attendanceRecords.date],
      set: { mark: sql`excluded.mark`, recordedBy: actor.staffId, recordedAt: sql`now()` },
    });
  // queue absence texts if school_settings.notify_absence_sms is on (section 8)
});
```

Results use the same upsert pattern, keyed on `(student_id, subject_id, term_id)`.

---

## 7. Sign-in and permissions

| Who | Signs in with | Portal |
|---|---|---|
| Staff | email + password (invite link sets the password) | `/admin` if role is admin, head_teacher or accountant; `/staff` if teacher |
| Parents | phone number + password from a set-up link (one-time SMS codes later) | parent portal (not built yet) |
| Learners (Basic 1 – JHS 3) | admission number + password from the school (Settings › Accounts) | `/student` |

As built:

- **Sessions:** `POST /auth/login` sets the `lms_session` cookie and also returns the token, so the Next.js server can send it as `Authorization: Bearer`. Sessions last 7 days.
- **Sign-in limits:**
  - 8 wrong passwords per sign-in name lock it for 15 minutes. This counter is kept in memory, so it needs moving to the database before the API runs on more than one instance.
  - A paused staff member cannot sign in.
- **Decorators:**
  - `@Public()`: no sign-in needed.
  - `@AdminPortal()`: any admin, head teacher or accountant.
  - `@RequirePermission('fees')`: also checks `role_permissions`. An admin passes every check.
- **Admin-only actions:** voiding a payment and changing role permissions.

How a request is checked:

- **Sessions:** the session is an HTTP-only, secure cookie holding a random token. Only a hash of
  the token is stored, in `sessions.token_hash`. The web app forwards the cookie when it calls the
  API from the server.
- **Session guard:** a global `SessionGuard` loads the user, their staff, student or guardian
  record, and the current term. It attaches all of this to the request.
- **Permissions:** `@Permission("fees")` checks `role_permissions` for the user's role. An admin
  passes every check.
- **Row-level limits** are applied inside the services:
  - Teachers only see their own classes and subjects, through `class_subjects` and
    `classes.class_teacher_id`.
  - Learners only see their own class's published work, and only their own submissions and
    results.
- **Login redirect:** the "Route sign-in to the right portal" step from earlier is done by the
  login endpoint. It returns the user's portal path.

Wait until sign-in exists before turning on Postgres row-level security. With a single API user,
the checks above are enough. RLS can be added later as a second safety net.

---

## 8. Background work

Use `@nestjs/schedule` for timed jobs and a small queue table, or pg-boss on the same database, for
sending messages.

| Job | When | What |
|---|---|---|
| Publish scheduled news | every minute | `status = 'scheduled' and publish_at <= now()` → `published` |
| Close overdue tests | every minute | submissions `in_progress` past `due_at` → auto-submit (matches the UI's auto hand-in) |
| Mark missed work | every 15 min | assessments closed (and not allow_late) → `not_started` submissions become `missed` |
| Send messages | queue | `message_recipients` with `queued` → SMS gateway / email provider; update `status` from delivery callbacks |
| Absence texts | after a register is saved | only if `notify_absence_sms` |
| Fee reminders | weekly, if `notify_fee_reminders` | families with a balance in the last two weeks of term |
| Notifications | on events | new enquiry, lesson plan submitted or reviewed, marks returned, new test open |
| Term start | when a term is made current | create `student_term_fees` from `fee_schedules` for every active learner |

---

## 9. Seed data

Built: `apps/api/src/db/seed.ts`. It loads the same invented school the screens show today:

- 20 staff
- 14 classes with their subject teachers
- 83 learners and their guardians
- fees and payments
- two weeks of registers
- results for every subject
- lesson plans, enquiries, announcements, the term calendar and news

Two things it does not load yet: weekly notes and assessments, which arrive with the staff and student portal endpoints.

**Never run the seed against `main`.**

- It refuses `NODE_ENV=production`.
- It refuses any database that is not local, unless `SEED_ALLOW_REMOTE=1` is set (for a Neon `dev` branch).
- It refuses a database that already has learners, unless you pass `--reset`.

---

## 10. Build order

Each step ends with one or more admin screens switched from sample data to the API. ✅ = API built and tested for the admin side; the screens are not switched over yet. In step 10, the admin timetable and lesson-plan review are built, and the staff and student portal parts are not.

| Step | What is built | Screens switched over |
|---|---|---|
| ✅ 1 | Foundation: Drizzle in `apps/api`, Neon branches, first migration, seed, DatabaseModule, config, error handling | none yet (`GET /health` checks the database) |
| ✅ 2 | Auth: users, sessions, invites, guard, permissions | the login page sends each role to its portal |
| ✅ 3 | Set-up | Classes, subjects, terms, Settings |
| ✅ 4 | Students and guardians | Students, student page, edit, export, search |
| ✅ 5 | Staff | staff list and profile, pause access, reset password |
| ✅ 6 | Fees | balances, the Record payment picker, receipts, fee schedule |
| ✅ 7 | Attendance and results | registers, score entry, report cards |
| ✅ 8 | Communication | announcements, messages (with an SMS provider), notifications |
| ✅ 9 | Admissions and website | enquiries (including the public form), news, calendar events; *file uploads still to do* |
| 10 | Teaching | timetable, lesson plans (staff and admin), weekly notes, assessments and submissions (staff and student) |
| 11 | Background jobs | the jobs in section 8 |

---

## 11. Questions for the school before building

1. **Fees:**
   - Are there discounts (siblings, staff children, scholarships)?
   - Are there other charges besides tuition (feeding, bus, PTA)?

   If so, `student_term_fees` needs line items instead of a single amount.
2. **Grading:** are the grade bands the GES 1–9 scale for every level, or only JHS? Lower primary
   may use a different scale.
3. **Payments:** which SMS gateway (Hubtel, mNotify, Arkesel …) and which email provider?
   Should Mobile Money payments come in automatically through a provider such as Hubtel or
   Paystack, or will the office always type them in?
4. **Parents:** do parents need their own portal now? It would show their child's fees, results
   and announcements. The schema already supports it.
5. **Retention:** how long should withdrawn learners' records be kept?

---

## 12. Running the API locally

No Neon account or Docker is needed for development. `pnpm db:local` runs Postgres in-process (PGlite) on port 5433, with its data kept in `apps/api/.pglite/`, which git ignores.

```bash
cd apps/api
pnpm db:local                       # terminal 1: leave running
# terminal 2, with apps/api/.env holding:
#   DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5433/postgres
#   DATABASE_URL_DIRECT=postgresql://postgres:postgres@127.0.0.1:5433/postgres
#   SEED_PASSWORD=<any dev password>
pnpm db:migrate
pnpm db:seed                        # add --reset to start again
pnpm start:dev                      # http://localhost:4000/api/v1
```

Sign in with `POST /api/v1/auth/login`, using `{"identifier": "i.annan@childtimeprep.edu.gh", "password": "<SEED_PASSWORD>"}`. That account is the administrator. Other seeded accounts:

- `r.boadu@…`: accountant
- `c.asante@…`: head teacher
- `k.nkrumah@…`: teacher, who gets a 403 on admin routes

Invite and reset links, and every SMS and email, are written to the API log until a provider is connected.

For Neon, put the pooled and direct connection strings from section 5 in `.env` instead, and run the seed only against the `dev` branch with `SEED_ALLOW_REMOTE=1`.

---

## References

- Neon: [Schema migration with Neon Postgres and Drizzle ORM](https://neon.com/docs/guides/drizzle-migrations) (use the direct connection string for migrations)
- Neon: [Connect from Drizzle to Neon](https://neon.com/docs/guides/drizzle)
- Drizzle: [Get started with Drizzle and Neon](https://orm.drizzle.team/docs/get-started/neon-new), [Drizzle with Neon Postgres](https://orm.drizzle.team/docs/tutorials/drizzle-with-neon)
