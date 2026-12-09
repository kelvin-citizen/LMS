import { BaseService } from "../api/base-service";
import type { Dashboard, SearchResults } from "@/types/api/dashboard";

const EMPTY_SEARCH = (q: string): SearchResults => ({ q, students: [], staff: [], classes: [], payments: [], enquiries: [] });

/** Admin home page and the top-bar search. Any admin-portal role. */
export class DashboardService extends BaseService {
  async get(): Promise<Dashboard> {
    try {
      return await this.api.get<Dashboard>("/admin/dashboard");
    } catch (error) {
      throw this.fail(error, "Could not load the dashboard.");
    }
  }

  /** Searches learners, staff, classes, receipts and enquiries. Under 2 characters returns nothing. */
  async search(q: string, signal?: AbortSignal): Promise<SearchResults> {
    const text = q.trim();
    if (text.length < 2) return EMPTY_SEARCH(text);
    try {
      return await this.api.get<SearchResults>("/admin/search", { query: { q: text }, signal });
    } catch (error) {
      throw this.fail(error, "Could not search.");
    }
  }
}

export const dashboardService = new DashboardService();
