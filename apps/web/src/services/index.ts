/**
 * API services for the web app. Each file holds one area's service class, which calls the API
 * with try/catch. Their request and response types live in src/types/api/<area>.ts.
 *
 * In a Client Component, use the ready-made instances (they send the session cookie):
 *
 *   import { studentsService, ApiError } from "@/services";
 *
 *   try {
 *     const page = await studentsService.list({ classId, q });
 *   } catch (error) {
 *     setError(error instanceof ApiError ? error.message : "Something went wrong.");
 *   }
 *
 * In a Server Component, Server Function or Route Handler, use getServerServices() from
 * "@/services/server" instead: the server has no browser cookie jar, so it forwards the token.
 */
import { ApiClient, apiClient } from "./api/api-client";
import { AdmissionsService } from "./admin/admissions";
import { AnnouncementsService } from "./admin/announcements";
import { AttendanceService } from "./admin/attendance";
import { ClassesService } from "./admin/classes";
import { DashboardService } from "./admin/dashboard";
import { FeesService } from "./admin/fees";
import { LessonPlansService } from "./admin/lesson-plans";
import { MessagesService } from "./admin/messages";
import { NewsService } from "./admin/news";
import { ReferenceService } from "./admin/reference";
import { ResultsService } from "./admin/results";
import { SettingsService } from "./admin/settings";
import { StaffService } from "./admin/staff";
import { StudentsService } from "./admin/students";
import { TimetableService } from "./admin/timetable";
import { AuthService } from "./auth";
import { NotificationsService } from "./notifications";
import { PublicService } from "./public";

/** Every service, all sharing one ApiClient. */
export function createServices(api: ApiClient = apiClient) {
  return {
    auth: new AuthService(api),
    notifications: new NotificationsService(api),
    public: new PublicService(api),
    admin: {
      dashboard: new DashboardService(api),
      reference: new ReferenceService(api),
      students: new StudentsService(api),
      staff: new StaffService(api),
      classes: new ClassesService(api),
      timetable: new TimetableService(api),
      attendance: new AttendanceService(api),
      results: new ResultsService(api),
      lessonPlans: new LessonPlansService(api),
      fees: new FeesService(api),
      messages: new MessagesService(api),
      announcements: new AnnouncementsService(api),
      admissions: new AdmissionsService(api),
      news: new NewsService(api),
      settings: new SettingsService(api),
    },
  };
}
export type Services = ReturnType<typeof createServices>;

// Shared pieces
export { ApiClient, apiClient, API_URL } from "./api/api-client";
export { ApiError, type FieldError } from "./api/api-error";
export { BaseService } from "./api/base-service";
export { cedisToPesewas, formatPesewas, pesewasToCedis } from "./api/money";
export type * from "@/types/api/common";

// Browser instances, one per service
export { authService, AuthService } from "./auth";
export type * from "@/types/api/auth";
export { notificationsService, NotificationsService } from "./notifications";
export type * from "@/types/api/notifications";
export { publicService, PublicService } from "./public";
export type * from "@/types/api/public";

export { dashboardService, DashboardService } from "./admin/dashboard";
export type * from "@/types/api/dashboard";
export { referenceService, ReferenceService } from "./admin/reference";
export type * from "@/types/api/reference";
export { studentsService, StudentsService } from "./admin/students";
export type * from "@/types/api/students";
export { staffService, StaffService } from "./admin/staff";
export type * from "@/types/api/staff";
export { classesService, ClassesService } from "./admin/classes";
export type * from "@/types/api/classes";
export { timetableService, TimetableService } from "./admin/timetable";
export type * from "@/types/api/timetable";
export { attendanceService, AttendanceService } from "./admin/attendance";
export type * from "@/types/api/attendance";
export { resultsService, ResultsService } from "./admin/results";
export type * from "@/types/api/results";
export { lessonPlansService, LessonPlansService } from "./admin/lesson-plans";
export type * from "@/types/api/lesson-plans";
export { feesService, FeesService } from "./admin/fees";
export type * from "@/types/api/fees";
export { messagesService, MessagesService } from "./admin/messages";
export type * from "@/types/api/messages";
export { announcementsService, AnnouncementsService } from "./admin/announcements";
export type * from "@/types/api/announcements";
export { admissionsService, AdmissionsService } from "./admin/admissions";
export type * from "@/types/api/admissions";
export { newsService, NewsService } from "./admin/news";
export type * from "@/types/api/news";
export { settingsService, SettingsService } from "./admin/settings";
export type * from "@/types/api/settings";
