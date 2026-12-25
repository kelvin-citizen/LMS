import type { Id, LessonPlan } from "@/types/api/common";
import { BaseService } from "../api/base-service";
import type { LessonPlanFilters, LessonPlanItem, LessonPlanList } from "@/types/api/lesson-plans";

/** Admin › Lesson plans: /admin/lesson-plans. Needs the "lesson_plan_approval" permission. */
export class LessonPlansService extends BaseService {
  async list(filters: LessonPlanFilters = {}): Promise<LessonPlanList> {
    try {
      return await this.api.get<LessonPlanList>("/admin/lesson-plans", { query: { ...filters } });
    } catch (error) {
      throw this.fail(error, "Could not load the lesson plans.");
    }
  }

  async get(planId: Id): Promise<LessonPlanItem> {
    try {
      return await this.api.get<LessonPlanItem>(`/admin/lesson-plans/${planId}`);
    } catch (error) {
      throw this.fail(error, "Could not load the lesson plan.");
    }
  }

  /** Approve, with optional feedback. The teacher is notified. */
  async approve(planId: Id, feedback?: string | null): Promise<LessonPlan> {
    try {
      return await this.api.post<LessonPlan>(`/admin/lesson-plans/${planId}/approve`, { feedback: feedback ?? null });
    } catch (error) {
      throw this.fail(error, "Could not approve the lesson plan.");
    }
  }

  /** Send back to the teacher. Feedback is required. */
  async return(planId: Id, feedback: string): Promise<LessonPlan> {
    try {
      return await this.api.post<LessonPlan>(`/admin/lesson-plans/${planId}/return`, { feedback });
    } catch (error) {
      throw this.fail(error, "Could not return the lesson plan.");
    }
  }
}

export const lessonPlansService = new LessonPlansService();
