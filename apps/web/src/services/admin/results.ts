import type { Id } from "@/types/api/common";
import { BaseService } from "../api/base-service";
import type { RemarksInput, ReportCard, ReportCardRemarks, SaveScoresInput, ScoreSheet } from "@/types/api/results";

/** Admin › Results and report cards. Needs the "results" permission. */
export class ResultsService extends BaseService {
  /** Score sheet for one class and subject (current term unless termId is given). */
  async sheet(classId: Id, subjectId: Id, termId?: Id): Promise<ScoreSheet> {
    try {
      return await this.api.get<ScoreSheet>("/admin/results", { query: { classId, subjectId, termId } });
    } catch (error) {
      throw this.fail(error, "Could not load the score sheet.");
    }
  }

  /** Save the sheet. Fails once the class's report cards are released. Returns the updated sheet. */
  async save(input: SaveScoresInput): Promise<ScoreSheet> {
    try {
      return await this.api.put<ScoreSheet>("/admin/results", input);
    } catch (error) {
      throw this.fail(error, "Could not save the scores.");
    }
  }

  async reportCard(studentId: Id, termId?: Id): Promise<ReportCard> {
    try {
      return await this.api.get<ReportCard>(`/admin/students/${studentId}/report-card`, { query: { termId } });
    } catch (error) {
      throw this.fail(error, "Could not load the report card.");
    }
  }

  async saveRemarks(studentId: Id, input: RemarksInput): Promise<ReportCardRemarks> {
    try {
      return await this.api.patch<ReportCardRemarks>(`/admin/report-cards/${studentId}`, input);
    } catch (error) {
      throw this.fail(error, "Could not save the remarks.");
    }
  }

  /** Learners and parents can now see the report cards, and the class's results lock. */
  async release(classId: Id, termId?: Id): Promise<{ released: number }> {
    try {
      return await this.api.post<{ released: number }>("/admin/report-cards/release", { classId, termId });
    } catch (error) {
      throw this.fail(error, "Could not release the report cards.");
    }
  }
}

export const resultsService = new ResultsService();
