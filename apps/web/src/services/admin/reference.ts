import { BaseService } from "../api/base-service";
import type { ReferenceData } from "@/types/api/reference";

/** /admin/reference: one call for every dropdown. Any admin-portal role. */
export class ReferenceService extends BaseService {
  private cached?: Promise<ReferenceData>;

  /** Fetched once and reused; pass refresh = true after changing classes, subjects or staff. */
  async get(refresh = false): Promise<ReferenceData> {
    if (!this.cached || refresh) {
      this.cached = this.load();
      // Don't keep a failed request: try again next time.
      this.cached.catch(() => {
        this.cached = undefined;
      });
    }
    return this.cached;
  }

  private async load(): Promise<ReferenceData> {
    try {
      return await this.api.get<ReferenceData>("/admin/reference");
    } catch (error) {
      throw this.fail(error, "Could not load the school's classes, subjects and staff.");
    }
  }
}

export const referenceService = new ReferenceService();
