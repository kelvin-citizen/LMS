import type { Id, Paged } from "@/types/api/common";
import { BaseService } from "../api/base-service";
import type { MessageDetail, MessageFilters, MessagePreview, MessageRow, PreviewInput, SendMessageInput, SentMessage } from "@/types/api/messages";

/** Admin › Messages (SMS and email): /admin/messages. Needs the "messages" permission. */
export class MessagesService extends BaseService {
  async list(filters: MessageFilters = {}): Promise<Paged<MessageRow>> {
    try {
      return await this.api.get<Paged<MessageRow>>("/admin/messages", { query: { ...filters } });
    } catch (error) {
      throw this.fail(error, "Could not load the messages.");
    }
  }

  async get(messageId: Id): Promise<MessageDetail> {
    try {
      return await this.api.get<MessageDetail>(`/admin/messages/${messageId}`);
    } catch (error) {
      throw this.fail(error, "Could not load the message.");
    }
  }

  /** Before sending: how many it reaches, who has no number/email, and SMS parts. */
  async preview(input: PreviewInput): Promise<MessagePreview> {
    try {
      return await this.api.post<MessagePreview>("/admin/messages/preview", input);
    } catch (error) {
      throw this.fail(error, "Could not work out who the message goes to.");
    }
  }

  /** Save and send. Delivery carries on in the background; check get() for each recipient's status. */
  async send(input: SendMessageInput): Promise<SentMessage> {
    try {
      return await this.api.post<SentMessage>("/admin/messages", input);
    } catch (error) {
      throw this.fail(error, "Could not send the message.");
    }
  }
}

export const messagesService = new MessagesService();
