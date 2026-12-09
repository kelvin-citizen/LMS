import type { Id, MessageResponse, StaffMember } from "@/types/api/common";
import { BaseService } from "../api/base-service";
import type { CreateStaffInput, StaffDetail, StaffFilters, StaffRow, UpdateStaffInput } from "@/types/api/staff";

/** Admin › Staff: /admin/staff. Needs the "staff" permission. */
export class StaffService extends BaseService {
  async list(filters: StaffFilters = {}): Promise<StaffRow[]> {
    try {
      return await this.api.get<StaffRow[]>("/admin/staff", { query: { ...filters } });
    } catch (error) {
      throw this.fail(error, "Could not load the staff list.");
    }
  }

  async get(staffId: Id): Promise<StaffDetail> {
    try {
      return await this.api.get<StaffDetail>(`/admin/staff/${staffId}`);
    } catch (error) {
      throw this.fail(error, "Could not load the staff member.");
    }
  }

  /** Adds the staff member and their account, and emails them a set-up link. */
  async create(input: CreateStaffInput): Promise<StaffMember> {
    try {
      return await this.api.post<StaffMember>("/admin/staff", input);
    } catch (error) {
      throw this.fail(error, "Could not add the staff member.");
    }
  }

  async update(staffId: Id, input: UpdateStaffInput): Promise<StaffMember> {
    try {
      return await this.api.patch<StaffMember>(`/admin/staff/${staffId}`, input);
    } catch (error) {
      throw this.fail(error, "Could not save the staff member.");
    }
  }

  /** Signs them out everywhere and blocks sign-in. Their records stay. */
  async pause(staffId: Id, reason?: string | null): Promise<StaffMember> {
    try {
      return await this.api.post<StaffMember>(`/admin/staff/${staffId}/pause`, { reason: reason ?? null });
    } catch (error) {
      throw this.fail(error, "Could not pause access.");
    }
  }

  async restore(staffId: Id): Promise<StaffMember> {
    try {
      return await this.api.post<StaffMember>(`/admin/staff/${staffId}/restore`);
    } catch (error) {
      throw this.fail(error, "Could not restore access.");
    }
  }

  /** Emails a reset link, or a fresh invite if they never finished setting up. */
  async resetPassword(staffId: Id): Promise<MessageResponse> {
    try {
      return await this.api.post<MessageResponse>(`/admin/staff/${staffId}/reset-password`);
    } catch (error) {
      throw this.fail(error, "Could not send the reset link.");
    }
  }
}

export const staffService = new StaffService();
