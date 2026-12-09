import type { Notification } from "./common";

export interface NotificationList {
  unread: number;
  /** The latest 30. */
  items: Notification[];
}
