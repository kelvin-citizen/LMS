/**
 * Services for server code (Server Components, Server Functions, Route Handlers).
 * Do not import this file from a Client Component: it reads the request's cookies.
 *
 *   import { getServerServices } from "@/services/server";
 *
 *   export default async function Page() {
 *     const { admin } = await getServerServices();
 *     const dashboard = await admin.dashboard.get();
 *     ...
 *   }
 */
import { cookies } from "next/headers";
import { ApiClient } from "./api/api-client";
import { SERVER_API_URL } from "./api/server-api-url";
import { createServices } from "./index";

/** Same name the API uses for its session cookie. */
export const SESSION_COOKIE = "lms_session";

/** An ApiClient that sends the signed-in person's session token as a Bearer header. */
export async function getServerApi(): Promise<ApiClient> {
  // Read the cookies first: it marks the page as per-request, so it is never prerendered at build.
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!SERVER_API_URL) {
    throw new Error("API_URL is not set: the Next.js server needs the API's full URL, e.g. https://api.example.com/api/v1.");
  }
  return new ApiClient({ baseUrl: SERVER_API_URL, token });
}

/** Every service, acting as the person making the current request. */
export async function getServerServices() {
  return createServices(await getServerApi());
}
