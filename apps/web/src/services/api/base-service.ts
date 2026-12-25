import { apiClient, type ApiClient } from "./api-client";
import { ApiError } from "./api-error";

/**
 * Every service extends this. It holds the ApiClient (the browser's by default, or a server one
 * that forwards the session token) and turns any failure into an ApiError with a clear message.
 */
export abstract class BaseService {
  constructor(protected readonly api: ApiClient = apiClient) {}

  /** Use in a catch block: `throw this.fail(error, "Could not load the students.")`. */
  protected fail(error: unknown, fallback: string): ApiError {
    const apiError = ApiError.from(error, fallback);
    if (process.env.NODE_ENV !== "production" && (apiError.status === 0 || apiError.status >= 500)) {
      console.error(`[${this.constructor.name}] ${fallback}`, error);
    }
    return apiError;
  }
}
