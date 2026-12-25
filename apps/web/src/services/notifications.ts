import type { Id } from "@/types/api/common";
import { BaseService } from "./api/base-service";
import type { NotificationList } from "@/types/api/notifications";

/** The bell, in every portal: /notifications. */
export class NotificationsService extends BaseService {
  async list(): Promise<NotificationList> {
    try {
      return await this.api.get<NotificationList>("/notifications");
    } catch (error) {
      throw this.fail(error, "Could not load your notifications.");
    }
  }

  async markRead(notificationId: Id): Promise<void> {
    try {
      await this.api.post<void>(`/notifications/${notificationId}/read`);
    } catch (error) {
      throw this.fail(error, "Could not mark the notification as read.");
    }
  }

  async markAllRead(): Promise<void> {
    try {
      await this.api.post<void>("/notifications/read-all");
    } catch (error) {
      throw this.fail(error, "Could not mark your notifications as read.");
    }
  }
}

export const notificationsService = new NotificationsService();
