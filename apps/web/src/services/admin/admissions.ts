import type { Enquiry, Id, Student } from "@/types/api/common";
import { BaseService } from "../api/base-service";
import type { CreateStudentInput } from "@/types/api/students";
import type { EnquiryFilters, EnquiryList, EnquiryNote, EnquiryDetail, UpdateEnquiryInput } from "@/types/api/admissions";

/** Admin › Admissions (website enquiries): /admin/enquiries. Needs the "students" permission. */
export class AdmissionsService extends BaseService {
  async list(filters: EnquiryFilters = {}): Promise<EnquiryList> {
    try {
      return await this.api.get<EnquiryList>("/admin/enquiries", { query: { ...filters } });
    } catch (error) {
      throw this.fail(error, "Could not load the enquiries.");
    }
  }

  async get(enquiryId: Id): Promise<EnquiryDetail> {
    try {
      return await this.api.get<EnquiryDetail>(`/admin/enquiries/${enquiryId}`);
    } catch (error) {
      throw this.fail(error, "Could not load the enquiry.");
    }
  }

  async update(enquiryId: Id, input: UpdateEnquiryInput): Promise<Enquiry> {
    try {
      return await this.api.patch<Enquiry>(`/admin/enquiries/${enquiryId}`, input);
    } catch (error) {
      throw this.fail(error, "Could not save the enquiry.");
    }
  }

  async addNote(enquiryId: Id, body: string): Promise<EnquiryNote> {
    try {
      return await this.api.post<EnquiryNote>(`/admin/enquiries/${enquiryId}/notes`, { body });
    } catch (error) {
      throw this.fail(error, "Could not add the note.");
    }
  }

  /** Admit the child from an admission enquiry. The enquiry is closed and linked to the new learner. */
  async enrol(enquiryId: Id, input: CreateStudentInput): Promise<Student> {
    try {
      return await this.api.post<Student>(`/admin/enquiries/${enquiryId}/enrol`, input);
    } catch (error) {
      throw this.fail(error, "Could not enrol the child.");
    }
  }
}

export const admissionsService = new AdmissionsService();
