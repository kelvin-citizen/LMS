import type { Id, IsoDate, Paged, Student } from "@/types/api/common";
import { BaseService } from "../api/base-service";
import type { CreateStudentInput, StudentDetail, StudentFilters, StudentRow, UpdateStudentInput } from "@/types/api/students";

/** Admin › Students: /admin/students. Needs the "students" permission. */
export class StudentsService extends BaseService {
  async list(filters: StudentFilters = {}): Promise<Paged<StudentRow>> {
    try {
      return await this.api.get<Paged<StudentRow>>("/admin/students", { query: { ...filters } });
    } catch (error) {
      throw this.fail(error, "Could not load the students.");
    }
  }

  /** For the learner picker: one class (or all) filtered by a search, up to 200 rows. */
  async search(q: string, classId?: Id): Promise<StudentRow[]> {
    try {
      const page = await this.api.get<Paged<StudentRow>>("/admin/students", { query: { q, classId, pageSize: 200 } });
      return page.items;
    } catch (error) {
      throw this.fail(error, "Could not search the students.");
    }
  }

  async get(studentId: Id): Promise<StudentDetail> {
    try {
      return await this.api.get<StudentDetail>(`/admin/students/${studentId}`);
    } catch (error) {
      throw this.fail(error, "Could not load the student.");
    }
  }

  /** Admit a learner. Their admission number (CTnnnn) is given by the API. */
  async create(input: CreateStudentInput): Promise<Student> {
    try {
      return await this.api.post<Student>("/admin/students", input);
    } catch (error) {
      throw this.fail(error, "Could not admit the student.");
    }
  }

  /** Edit details, move class or update the primary guardian. */
  async update(studentId: Id, input: UpdateStudentInput): Promise<Student> {
    try {
      return await this.api.patch<Student>(`/admin/students/${studentId}`, input);
    } catch (error) {
      throw this.fail(error, "Could not save the student.");
    }
  }

  async moveClass(studentId: Id, classId: Id): Promise<Student> {
    try {
      return await this.api.patch<Student>(`/admin/students/${studentId}`, { classId });
    } catch (error) {
      throw this.fail(error, "Could not move the student.");
    }
  }

  async withdraw(studentId: Id, input: { leftOn?: IsoDate; statusNote?: string | null } = {}): Promise<Student> {
    try {
      return await this.api.patch<Student>(`/admin/students/${studentId}`, { status: "withdrawn", ...input });
    } catch (error) {
      throw this.fail(error, "Could not withdraw the student.");
    }
  }

  /** Link for the browser to download the CSV itself (the session cookie goes with it). */
  exportCsvUrl(filters: Omit<StudentFilters, "page" | "pageSize"> = {}): string {
    return this.api.url("/admin/students/export.csv", { ...filters });
  }

  /** The CSV as a file, e.g. to save with a custom name. */
  async exportCsv(filters: Omit<StudentFilters, "page" | "pageSize"> = {}): Promise<Blob> {
    try {
      return await this.api.blob("/admin/students/export.csv", { query: { ...filters } });
    } catch (error) {
      throw this.fail(error, "Could not export the students.");
    }
  }
}

export const studentsService = new StudentsService();
