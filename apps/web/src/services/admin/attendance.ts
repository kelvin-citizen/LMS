import type { Id, IsoDate } from "@/types/api/common";
import { BaseService } from "../api/base-service";
import type { AttendanceOverviewRow, Register, SaveRegisterInput } from "@/types/api/attendance";

/** Admin › Attendance: /admin/attendance. Needs the "attendance" permission. */
export class AttendanceService extends BaseService {
  /** Every class for a day: register taken or not, with counts. */
  async overview(date: IsoDate): Promise<AttendanceOverviewRow[]> {
    try {
      return await this.api.get<AttendanceOverviewRow[]>("/admin/attendance/overview", { query: { date } });
    } catch (error) {
      throw this.fail(error, "Could not load the attendance overview.");
    }
  }

  /** One class's register for a day. */
  async register(classId: Id, date: IsoDate): Promise<Register> {
    try {
      return await this.api.get<Register>("/admin/attendance", { query: { classId, date } });
    } catch (error) {
      throw this.fail(error, "Could not load the register.");
    }
  }

  /** Save the whole register. Saving the same day again updates the marks. Returns the saved register. */
  async save(input: SaveRegisterInput): Promise<Register> {
    try {
      return await this.api.put<Register>("/admin/attendance", input);
    } catch (error) {
      throw this.fail(error, "Could not save the register.");
    }
  }
}

export const attendanceService = new AttendanceService();
