import type { IsoDate, MessageResponse, NewsCategory } from "@/types/api/common";
import { BaseService } from "./api/base-service";
import type { PublicSchool, PublicNewsItem, PublicNewsPost, PublicEvent, EnquiryInput } from "@/types/api/public";

/** The public website: /public/*. No sign-in needed. */
export class PublicService extends BaseService {
  async school(): Promise<PublicSchool> {
    try {
      return await this.api.get<PublicSchool>("/public/school");
    } catch (error) {
      throw this.fail(error, "Could not load the school details.");
    }
  }

  async news(filters: { category?: NewsCategory; limit?: number } = {}): Promise<PublicNewsItem[]> {
    try {
      return await this.api.get<PublicNewsItem[]>("/public/news", { query: { ...filters } });
    } catch (error) {
      throw this.fail(error, "Could not load the news.");
    }
  }

  /** One post by its slug, or null when it does not exist or is not published. */
  async newsPost(slug: string): Promise<PublicNewsPost | null> {
    try {
      return await this.api.get<PublicNewsPost>(`/public/news/${encodeURIComponent(slug)}`);
    } catch (error) {
      const apiError = this.fail(error, "Could not load the post.");
      if (apiError.isNotFound) return null;
      throw apiError;
    }
  }

  /** Public calendar events, optionally only those still running on or after `from`. */
  async events(filters: { from?: IsoDate } = {}): Promise<PublicEvent[]> {
    try {
      return await this.api.get<PublicEvent[]>("/public/events", { query: { ...filters } });
    } catch (error) {
      throw this.fail(error, "Could not load the calendar.");
    }
  }

  async sendEnquiry(input: EnquiryInput): Promise<MessageResponse> {
    try {
      return await this.api.post<MessageResponse>("/public/enquiries", input);
    } catch (error) {
      throw this.fail(error, "Could not send your enquiry. Please call the school office.");
    }
  }
}

export const publicService = new PublicService();