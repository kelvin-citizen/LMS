import { ApiError, type FieldError } from "./api-error";

/** Values allowed in a query string. undefined, null and "" are left out. */
export type QueryValue = string | number | boolean | null | undefined | (string | number)[];
export type Query = Record<string, QueryValue>;

export interface RequestOptions {
  query?: Query;
  body?: unknown;
  headers?: HeadersInit;
  signal?: AbortSignal;
  /** Next.js fetch caching. Defaults to "no-store": API data is per user and changes often. */
  cache?: RequestCache;
}

export interface ApiClientOptions {
  /** e.g. http://localhost:4000/api/v1 */
  baseUrl?: string;
  /** Session token, sent as a Bearer header. Used on the server, where there is no browser cookie jar. */
  token?: string;
  /**
   * Server only: cache GET responses for this many seconds (Next.js fetch revalidation) instead of
   * fetching on every request. For public website content that is the same for everyone.
   */
  revalidate?: number;
}

/** The API's base URL: NEXT_PUBLIC_API_URL, or the local API in development. */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1").replace(/\/+$/, "");

/**
 * Thin wrapper around fetch for the LMS API.
 * - In the browser it sends the `lms_session` cookie (credentials: "include").
 * - On the server, pass the token instead (see server-api.ts).
 * - Every failure is thrown as an ApiError.
 */
export class ApiClient {
  readonly baseUrl: string;
  private readonly token?: string;
  private readonly revalidate?: number;

  constructor(options: ApiClientOptions = {}) {
    this.baseUrl = (options.baseUrl ?? API_URL).replace(/\/+$/, "");
    this.token = options.token;
    this.revalidate = options.revalidate;
  }

  get<T>(path: string, options?: Omit<RequestOptions, "body">) {
    return this.request<T>("GET", path, options);
  }
  post<T>(path: string, body?: unknown, options?: Omit<RequestOptions, "body">) {
    return this.request<T>("POST", path, { ...options, body });
  }
  put<T>(path: string, body?: unknown, options?: Omit<RequestOptions, "body">) {
    return this.request<T>("PUT", path, { ...options, body });
  }
  patch<T>(path: string, body?: unknown, options?: Omit<RequestOptions, "body">) {
    return this.request<T>("PATCH", path, { ...options, body });
  }
  delete<T = void>(path: string, options?: Omit<RequestOptions, "body">) {
    return this.request<T>("DELETE", path, options);
  }

  /** Full URL for a path, e.g. for a download link the browser opens itself. */
  url(path: string, query?: Query): string {
    const qs = toQueryString(query);
    return `${this.baseUrl}${path.startsWith("/") ? path : `/${path}`}${qs ? `?${qs}` : ""}`;
  }

  /** Fetch a file (e.g. the students CSV) as a Blob. */
  async blob(path: string, options: Omit<RequestOptions, "body"> = {}): Promise<Blob> {
    const response = await this.send("GET", path, options);
    try {
      return await response.blob();
    } catch (error) {
      throw new ApiError(response.status, "Could not read the downloaded file.", { cause: error });
    }
  }

  async request<T>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
    const response = await this.send(method, path, options);
    if (response.status === 204) return undefined as T;
    try {
      const text = await response.text();
      return (text ? JSON.parse(text) : undefined) as T;
    } catch (error) {
      throw new ApiError(response.status, "The server sent a response that could not be read.", { cause: error });
    }
  }

  private async send(method: string, path: string, options: RequestOptions): Promise<Response> {
    const headers = new Headers(options.headers);
    headers.set("Accept", "application/json");
    if (options.body !== undefined) headers.set("Content-Type", "application/json");
    if (this.token) headers.set("Authorization", `Bearer ${this.token}`);

    let response: Response;
    try {
      response = await fetch(this.url(path, options.query), {
        method,
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        credentials: "include",
        ...(options.cache === undefined && this.revalidate !== undefined && method === "GET"
          ? { next: { revalidate: this.revalidate } }
          : { cache: options.cache ?? "no-store" }),
        signal: options.signal,
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") throw new ApiError(0, "The request was cancelled.", { cause: error });
      throw new ApiError(0, "Could not reach the server. Check your connection and try again.", { cause: error });
    }

    if (!response.ok) throw await toApiError(response);
    return response;
  }
}

/** Build an ApiError from an error response: { statusCode, message, errors? }. */
async function toApiError(response: Response): Promise<ApiError> {
  let body: unknown;
  try {
    const text = await response.text();
    body = text ? JSON.parse(text) : undefined;
  } catch {
    body = undefined;
  }
  const data = (body && typeof body === "object" ? body : {}) as { message?: unknown; errors?: unknown };
  const message = Array.isArray(data.message)
    ? data.message.join(" ")
    : typeof data.message === "string"
      ? data.message
      : defaultMessage(response.status);
  const fieldErrors = Array.isArray(data.errors) ? (data.errors as FieldError[]) : [];
  return new ApiError(response.status, message, { fieldErrors, body });
}

function defaultMessage(status: number): string {
  if (status === 401) return "Please sign in.";
  if (status === 403) return "You do not have permission to do that.";
  if (status === 404) return "Not found.";
  if (status === 429) return "Too many attempts. Please wait a few minutes and try again.";
  if (status >= 500) return "Something went wrong. Please try again.";
  return "The request could not be completed.";
}

export function toQueryString(query?: Query): string {
  if (!query) return "";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue;
    if (Array.isArray(value)) value.forEach((v) => params.append(key, String(v)));
    else params.set(key, String(value));
  }
  return params.toString();
}

/** The client the browser uses: cookie-based, shared by every service. */
export const apiClient = new ApiClient();
