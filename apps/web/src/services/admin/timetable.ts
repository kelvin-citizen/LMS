import { ApiError } from "../api/api-error";
import type { Id } from "@/types/api/common";
import { BaseService } from "../api/base-service";
import type { ClassTimetable, SaveTimetableResult, TeacherTimetable, TimetableClash, TimetableSlotInput } from "@/types/api/timetable";

/** Admin › Timetable: /admin/timetable. Needs the "students" permission. */
export class TimetableService extends BaseService {
  async forClass(classId: Id, termId?: Id): Promise<ClassTimetable> {
    try {
      return await this.api.get<ClassTimetable>("/admin/timetable", { query: { classId, termId } });
    } catch (error) {
      throw this.fail(error, "Could not load the timetable.");
    }
  }

  async forTeacher(staffId: Id): Promise<TeacherTimetable> {
    try {
      return await this.api.get<TeacherTimetable>(`/admin/timetable/teacher/${staffId}`);
    } catch (error) {
      throw this.fail(error, "Could not load the teacher's timetable.");
    }
  }

  /**
   * Save the class's whole week (replaces it). If a teacher would be in two classes at once the
   * API answers 409; read the clashes with TimetableService.clashes(error).
   */
  async save(classId: Id, slots: TimetableSlotInput[], termId?: Id): Promise<SaveTimetableResult> {
    try {
      return await this.api.put<SaveTimetableResult>(`/admin/timetable/${classId}`, { termId, slots });
    } catch (error) {
      throw this.fail(error, "Could not save the timetable.");
    }
  }

  /** The teacher clashes in a failed save, or [] for any other error. */
  static clashes(error: unknown): TimetableClash[] {
    if (!(error instanceof ApiError) || !error.isConflict) return [];
    const body = error.body as { clashes?: TimetableClash[] } | undefined;
    return body?.clashes ?? [];
  }
}

export const timetableService = new TimetableService();
