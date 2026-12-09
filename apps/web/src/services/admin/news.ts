import type { CalendarEvent, Id, NewsPost } from "@/types/api/common";
import { BaseService } from "../api/base-service";
import type { CalendarFilters, CreateEventInput, CreateNewsInput, NewsFilters, NewsRow, UpdateEventInput, UpdateNewsInput } from "@/types/api/news";

/** Admin › News (website posts) and the school calendar. Needs the "news" permission. */
export class NewsService extends BaseService {
  async list(filters: NewsFilters = {}): Promise<NewsRow[]> {
    try {
      return await this.api.get<NewsRow[]>("/admin/news", { query: { ...filters } });
    } catch (error) {
      throw this.fail(error, "Could not load the news posts.");
    }
  }

  async get(postId: Id): Promise<NewsPost> {
    try {
      return await this.api.get<NewsPost>(`/admin/news/${postId}`);
    } catch (error) {
      throw this.fail(error, "Could not load the post.");
    }
  }

  async create(input: CreateNewsInput): Promise<NewsPost> {
    try {
      return await this.api.post<NewsPost>("/admin/news", input);
    } catch (error) {
      throw this.fail(error, "Could not save the post.");
    }
  }

  async update(postId: Id, input: UpdateNewsInput): Promise<NewsPost> {
    try {
      return await this.api.patch<NewsPost>(`/admin/news/${postId}`, input);
    } catch (error) {
      throw this.fail(error, "Could not save the post.");
    }
  }

  async remove(postId: Id): Promise<void> {
    try {
      await this.api.delete(`/admin/news/${postId}`);
    } catch (error) {
      throw this.fail(error, "Could not delete the post.");
    }
  }

  async events(filters: CalendarFilters = {}): Promise<CalendarEvent[]> {
    try {
      return await this.api.get<CalendarEvent[]>("/admin/calendar-events", { query: { ...filters } });
    } catch (error) {
      throw this.fail(error, "Could not load the calendar.");
    }
  }

  async createEvent(input: CreateEventInput): Promise<CalendarEvent> {
    try {
      return await this.api.post<CalendarEvent>("/admin/calendar-events", input);
    } catch (error) {
      throw this.fail(error, "Could not add the event.");
    }
  }

  async updateEvent(eventId: Id, input: UpdateEventInput): Promise<CalendarEvent> {
    try {
      return await this.api.patch<CalendarEvent>(`/admin/calendar-events/${eventId}`, input);
    } catch (error) {
      throw this.fail(error, "Could not save the event.");
    }
  }

  async removeEvent(eventId: Id): Promise<void> {
    try {
      await this.api.delete(`/admin/calendar-events/${eventId}`);
    } catch (error) {
      throw this.fail(error, "Could not delete the event.");
    }
  }
}

export const newsService = new NewsService();
