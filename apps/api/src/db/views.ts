import { integer, pgView, smallint, text, uuid } from "drizzle-orm/pg-core";

// Read-only descriptions of the SQL views created in drizzle/0001_views_and_reference_data.sql, so they can be used
// in typed select/join queries. `.existing()` tells drizzle-kit not to create or alter them.

/** Fee balance per learner per term. fee_status: 'paid' | 'part_paid' | 'owing'. */
export const studentFeeBalances = pgView("student_fee_balances", {
  studentId: uuid("student_id").notNull(),
  termId: uuid("term_id").notNull(),
  duePesewas: integer("due_pesewas").notNull(),
  paidPesewas: integer("paid_pesewas").notNull(),
  balancePesewas: integer("balance_pesewas").notNull(),
  feeStatus: text("fee_status").$type<"paid" | "part_paid" | "owing">().notNull(),
}).existing();

/** Attendance per learner per term. Late counts as present. */
export const studentTermAttendance = pgView("student_term_attendance", {
  studentId: uuid("student_id").notNull(),
  termId: uuid("term_id").notNull(),
  daysMarked: integer("days_marked").notNull(),
  daysPresent: integer("days_present").notNull(),
  percent: smallint("percent"),
}).existing();

/** Complete results with grade, remark and position in class for each subject. */
export const resultPositions = pgView("result_positions", {
  studentId: uuid("student_id").notNull(),
  subjectId: uuid("subject_id").notNull(),
  termId: uuid("term_id").notNull(),
  classId: uuid("class_id").notNull(),
  classScore: smallint("class_score").notNull(),
  examScore: smallint("exam_score").notNull(),
  total: smallint("total").notNull(),
  grade: smallint("grade").notNull(),
  remark: text("remark").notNull(),
  position: integer("position").notNull(),
}).existing();
