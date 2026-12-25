import type { ClassRecord, Id } from "@/types/api/common";
import { BaseService } from "../api/base-service";
import type { ClassDetail, ClassRow, ClassSubjectInput, CreateClassInput, SubjectTeacher, UpdateClassInput } from "@/types/api/classes";

/** Admin › Classes: /admin/classes. Needs the "students" permission. */
export class ClassesService extends BaseService {
  async list(): Promise<ClassRow[]> {
    try {
      return await this.api.get<ClassRow[]>("/admin/classes");
    } catch (error) {
      throw this.fail(error, "Could not load the classes.");
    }
  }

  async get(classId: Id): Promise<ClassDetail> {
    try {
      return await this.api.get<ClassDetail>(`/admin/classes/${classId}`);
    } catch (error) {
      throw this.fail(error, "Could not load the class.");
    }
  }

  /** New classes start with every subject and no subject teachers. */
  async create(input: CreateClassInput): Promise<ClassRecord> {
    try {
      return await this.api.post<ClassRecord>("/admin/classes", input);
    } catch (error) {
      throw this.fail(error, "Could not add the class.");
    }
  }

  async update(classId: Id, input: UpdateClassInput): Promise<ClassRecord> {
    try {
      return await this.api.patch<ClassRecord>(`/admin/classes/${classId}`, input);
    } catch (error) {
      throw this.fail(error, "Could not save the class.");
    }
  }

  /** A class with learners cannot be archived: move them first. */
  async archive(classId: Id): Promise<ClassRecord> {
    try {
      return await this.api.patch<ClassRecord>(`/admin/classes/${classId}`, { archived: true });
    } catch (error) {
      throw this.fail(error, "Could not archive the class.");
    }
  }

  async restore(classId: Id): Promise<ClassRecord> {
    try {
      return await this.api.patch<ClassRecord>(`/admin/classes/${classId}`, { archived: false });
    } catch (error) {
      throw this.fail(error, "Could not restore the class.");
    }
  }

  /** Replace the class's subjects and who teaches each. The timetable follows. */
  async setSubjects(classId: Id, subjects: ClassSubjectInput[]): Promise<SubjectTeacher[]> {
    try {
      return await this.api.put<SubjectTeacher[]>(`/admin/classes/${classId}/subjects`, { subjects });
    } catch (error) {
      throw this.fail(error, "Could not save the subject teachers.");
    }
  }
}

export const classesService = new ClassesService();
