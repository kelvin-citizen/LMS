import type { Id, LessonPlan, LessonPlanStatus } from "./common";

export interface LessonPlanFilters {
  /** Default "submitted" (waiting for review). Drafts are never shown. */
  status?: Exclude<LessonPlanStatus, "draft"> | "all";
  teacherId?: Id;
  classId?: Id;
  week?: number;
  /** Topic or teacher name. */
  q?: string;
}

export interface LessonPlanItem extends LessonPlan {
  teacher: string;
  className: string;
  subject: string;
}

export interface LessonPlanList {
  /** e.g. { submitted: 4, approved: 12, returned: 1 } for the current term. */
  counts: Partial<Record<LessonPlanStatus, number>>;
  items: LessonPlanItem[];
}
