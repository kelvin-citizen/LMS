import type { AccountStatus, EditableRole, Id, MessageResponse, Permission, SchoolSettings, Term } from "@/types/api/common";
import { BaseService } from "../api/base-service";
import type {
  AcademicYearWithTerms,
  AccountFilters,
  AccountRow,
  CreateYearInput,
  GuardianAccountResult,
  MakeCurrentResult,
  RolesSettings,
  StudentAccountResult,
  TermDatesInput,
  UpdateSettingsInput,
} from "@/types/api/settings";

/** Admin › Settings: school details, academic years, roles and accounts. Needs the "settings" permission. */
export class SettingsService extends BaseService {
  // ---- School details ----
  async get(): Promise<SchoolSettings> {
    try {
      return await this.api.get<SchoolSettings>("/admin/settings");
    } catch (error) {
      throw this.fail(error, "Could not load the settings.");
    }
  }

  async update(input: UpdateSettingsInput): Promise<SchoolSettings> {
    try {
      return await this.api.patch<SchoolSettings>("/admin/settings", input);
    } catch (error) {
      throw this.fail(error, "Could not save the settings.");
    }
  }

  // ---- Academic years and terms ----
  async academicYears(): Promise<AcademicYearWithTerms[]> {
    try {
      return await this.api.get<AcademicYearWithTerms[]>("/admin/academic-years");
    } catch (error) {
      throw this.fail(error, "Could not load the academic years.");
    }
  }

  /** Adds the year and its three terms. */
  async createYear(input: CreateYearInput): Promise<AcademicYearWithTerms> {
    try {
      return await this.api.post<AcademicYearWithTerms>("/admin/academic-years", input);
    } catch (error) {
      throw this.fail(error, "Could not add the academic year.");
    }
  }

  async updateTerm(termId: Id, dates: TermDatesInput): Promise<Term> {
    try {
      return await this.api.patch<Term>(`/admin/terms/${termId}`, dates);
    } catch (error) {
      throw this.fail(error, "Could not save the term dates.");
    }
  }

  /** Start a term: copies the previous fee schedule if it has none, and bills every learner. */
  async makeCurrentTerm(termId: Id): Promise<MakeCurrentResult> {
    try {
      return await this.api.post<MakeCurrentResult>(`/admin/terms/${termId}/make-current`);
    } catch (error) {
      throw this.fail(error, "Could not make this the current term.");
    }
  }

  // ---- Roles and permissions ----
  async roles(): Promise<RolesSettings> {
    try {
      return await this.api.get<RolesSettings>("/admin/roles");
    } catch (error) {
      throw this.fail(error, "Could not load the roles.");
    }
  }

  /** Administrators only. Takes effect at each person's next request. */
  async setRolePermissions(role: EditableRole, permissions: Permission[]): Promise<RolesSettings> {
    try {
      return await this.api.put<RolesSettings>(`/admin/roles/${role}/permissions`, { permissions });
    } catch (error) {
      throw this.fail(error, "Could not save the role's permissions.");
    }
  }

  // ---- Sign-in accounts ----
  async accounts(filters: AccountFilters = {}): Promise<AccountRow[]> {
    try {
      return await this.api.get<AccountRow[]>("/admin/accounts", { query: { ...filters } });
    } catch (error) {
      throw this.fail(error, "Could not load the accounts.");
    }
  }

  /** Email a set-up or reset link to the account's email address. */
  async sendLink(userId: Id): Promise<MessageResponse> {
    try {
      return await this.api.post<MessageResponse>(`/admin/accounts/${userId}/send-link`);
    } catch (error) {
      throw this.fail(error, "Could not send the link.");
    }
  }

  /** Pause or reactivate a parent or learner account. Staff use StaffService.pause. */
  async setAccountStatus(userId: Id, status: Exclude<AccountStatus, "invited">): Promise<{ id: Id; status: AccountStatus }> {
    try {
      return await this.api.patch<{ id: Id; status: AccountStatus }>(`/admin/accounts/${userId}`, { status });
    } catch (error) {
      throw this.fail(error, "Could not change the account.");
    }
  }

  /** Create or reset a learner's account with a password the office gives them (min 8 characters). */
  async setStudentAccount(studentId: Id, password: string): Promise<StudentAccountResult> {
    try {
      return await this.api.put<StudentAccountResult>(`/admin/accounts/student/${studentId}`, { password });
    } catch (error) {
      throw this.fail(error, "Could not set up the learner's account.");
    }
  }

  /** Create a parent account. With no email on file, the set-up link comes back to pass on by SMS. */
  async createGuardianAccount(guardianId: Id): Promise<GuardianAccountResult> {
    try {
      return await this.api.post<GuardianAccountResult>(`/admin/accounts/guardian/${guardianId}`);
    } catch (error) {
      throw this.fail(error, "Could not create the parent's account.");
    }
  }
}

export const settingsService = new SettingsService();
