import type { Announcement, Id } from "@/types/api/common";
import { BaseService } from "../api/base-service";
import type { AnnouncementRow, CreateAnnouncementInput, UpdateAnnouncementInput } from "@/types/api/announcements";

/** Admin › Announcements (notices in the portals): /admin/announcements. Needs "messages". */
export class AnnouncementsService extends BaseService {
  async list(status: "published" | "draft" | "all" = "all"): Promise<AnnouncementRow[]> {
    try {
      return await this.api.get<AnnouncementRow[]>("/admin/announcements", { query: { status } });
    } catch (error) {
      throw this.fail(error, "Could not load the announcements.");
    }
  }

  async create(input: CreateAnnouncementInput): Promise<Announcement> {
    try {
      return await this.api.post<Announcement>("/admin/announcements", input);
    } catch (error) {
      throw this.fail(error, "Could not save the announcement.");
    }
  }

  async update(announcementId: Id, input: UpdateAnnouncementInput): Promise<Announcement> {
    try {
      return await this.api.patch<Announcement>(`/admin/announcements/${announcementId}`, input);
    } catch (error) {
      throw this.fail(error, "Could not save the announcement.");
    }
  }

  async publish(announcementId: Id): Promise<Announcement> {
    try {
      return await this.api.post<Announcement>(`/admin/announcements/${announcementId}/publish`);
    } catch (error) {
      throw this.fail(error, "Could not publish the announcement.");
    }
  }

  async unpublish(announcementId: Id): Promise<Announcement> {
    try {
      return await this.api.post<Announcement>(`/admin/announcements/${announcementId}/unpublish`);
    } catch (error) {
      throw this.fail(error, "Could not unpublish the announcement.");
    }
  }

  /** Drafts only: unpublish a published announcement first. */
  async remove(announcementId: Id): Promise<void> {
    try {
      await this.api.delete(`/admin/announcements/${announcementId}`);
    } catch (error) {
      throw this.fail(error, "Could not delete the announcement.");
    }
  }
}

export const announcementsService = new AnnouncementsService();
