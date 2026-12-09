-- Views used by several screens, and the reference data a fresh database needs.
-- Hand-written (drizzle-kit generate --custom). The view columns are described in src/views.ts.

-- Fee balance per learner per term (Fees page, student page, dashboard, "owing" message group).
create view student_fee_balances as
select
  f.student_id,
  f.term_id,
  f.amount_pesewas                                         as due_pesewas,
  coalesce(sum(p.amount_pesewas), 0)::integer              as paid_pesewas,
  (f.amount_pesewas - coalesce(sum(p.amount_pesewas), 0))::integer as balance_pesewas,
  case
    when coalesce(sum(p.amount_pesewas), 0) >= f.amount_pesewas then 'paid'
    when coalesce(sum(p.amount_pesewas), 0) = 0 then 'owing'
    else 'part_paid'
  end                                                      as fee_status
from student_term_fees f
left join payments p
  on p.student_id = f.student_id and p.term_id = f.term_id and p.voided_at is null
group by f.student_id, f.term_id, f.amount_pesewas;
--> statement-breakpoint
-- Attendance % per learner per term (lists, class page, report card). Late counts as present.
create view student_term_attendance as
select
  student_id,
  term_id,
  count(*)::integer                                                    as days_marked,
  (count(*) filter (where mark in ('present', 'late')))::integer       as days_present,
  round(100.0 * count(*) filter (where mark in ('present', 'late')) / nullif(count(*), 0))::smallint as percent
from attendance_records
group by student_id, term_id;
--> statement-breakpoint
-- Results with grade and position in class per subject (Results page, report card).
create view result_positions as
select
  r.*,
  g.grade,
  g.remark,
  (rank() over (partition by r.term_id, r.class_id, r.subject_id order by r.total desc))::integer as position
from results r
join lateral (
  select grade, remark from grade_bands where min_total <= r.total order by min_total desc limit 1
) g on true
where r.class_score is not null and r.exam_score is not null;
--> statement-breakpoint

-- Reference data
insert into school_settings (school_name, motto, office_phone, office_email) values
  ('Child Time Preparatory & JHS', 'Knowledge Is Golden', '020 819 1651', 'childtimeschool21@gmail.com');
--> statement-breakpoint
insert into grade_bands (grade, min_total, remark) values
  (1, 80, 'Highest'), (2, 70, 'Higher'), (3, 65, 'High'), (4, 60, 'High average'), (5, 55, 'Average'),
  (6, 50, 'Low average'), (7, 45, 'Low'), (8, 40, 'Lower'), (9, 0, 'Lowest');
--> statement-breakpoint
insert into periods (period, starts_at, ends_at, break_after, break_ends) values
  (1, '08:00', '08:50', null, null),
  (2, '08:50', '09:40', 'Break', '10:10'),
  (3, '10:10', '11:00', null, null),
  (4, '11:00', '11:50', null, null),
  (5, '11:50', '12:40', 'Lunch', '13:20'),
  (6, '13:20', '14:10', null, null),
  (7, '14:10', '15:00', null, null);
--> statement-breakpoint
insert into subjects (code, name, sort_order) values
  ('eng', 'English Language', 1), ('math', 'Mathematics', 2), ('sci', 'Integrated Science', 3),
  ('soc', 'Social Studies', 4), ('comp', 'Computing', 5), ('rme', 'Religious & Moral Education', 6),
  ('cad', 'Creative Arts & Design', 7), ('fre', 'French', 8);
--> statement-breakpoint
insert into role_permissions (role, permission) values
  ('head_teacher', 'students'), ('head_teacher', 'staff'), ('head_teacher', 'attendance'),
  ('head_teacher', 'results'), ('head_teacher', 'messages'), ('head_teacher', 'lesson_plan_approval'),
  ('teacher', 'attendance'), ('teacher', 'results'),
  ('accountant', 'fees'), ('accountant', 'messages');
