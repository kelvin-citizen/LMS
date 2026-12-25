/** One field the API rejected, e.g. { field: "guardian.phone", message: "Required" }. */
export interface FieldError {
  field: string;
  message: string;
}

/**
 * Every failed API call ends up as an ApiError, so a screen only needs one catch:
 *
 *   try {
 *     await studentsService.create(form);
 *   } catch (error) {
 *     if (error instanceof ApiError) setErrors(error.fieldErrors);
 *   }
 */
export class ApiError extends Error {
  /** HTTP status. 0 means the request never reached the API (offline, API down, CORS). */
  readonly status: number;
  /** Per-field validation messages from a 400 response; empty otherwise. */
  readonly fieldErrors: FieldError[];
  /** The raw response body, for anything extra (e.g. `clashes` on a timetable 409). */
  readonly body: unknown;

  constructor(status: number, message: string, options: { fieldErrors?: FieldError[]; body?: unknown; cause?: unknown } = {}) {
    super(message, { cause: options.cause });
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = options.fieldErrors ?? [];
    this.body = options.body;
  }

  get isNetworkError() {
    return this.status === 0;
  }
  get isUnauthorized() {
    return this.status === 401;
  }
  get isForbidden() {
    return this.status === 403;
  }
  get isNotFound() {
    return this.status === 404;
  }
  get isConflict() {
    return this.status === 409;
  }
  get isValidation() {
    return this.status === 400 && this.fieldErrors.length > 0;
  }

  /** The message for one form field, if the API rejected it. */
  fieldError(field: string): string | undefined {
    return this.fieldErrors.find((e) => e.field === field)?.message;
  }

  /** Field messages as an object, ready for a form: { firstName: "Required" }. */
  fieldErrorMap(): Record<string, string> {
    return Object.fromEntries(this.fieldErrors.map((e) => [e.field, e.message]));
  }

  /**
   * Turn anything thrown into an ApiError. Keeps the API's own message for 4xx errors (they are
   * written for people); uses `fallback` for network failures, 5xx errors and unexpected throws.
   */
  static from(error: unknown, fallback = "Something went wrong. Please try again."): ApiError {
    if (error instanceof ApiError) {
      if (error.status === 0 || error.status >= 500) {
        return new ApiError(error.status, `${fallback} ${error.status === 0 ? "Check your connection and try again." : ""}`.trim(), {
          fieldErrors: error.fieldErrors,
          body: error.body,
          cause: error,
        });
      }
      return error;
    }
    if (error instanceof DOMException && error.name === "AbortError") {
      return new ApiError(0, "The request was cancelled.", { cause: error });
    }
    return new ApiError(0, fallback, { cause: error });
  }
}
