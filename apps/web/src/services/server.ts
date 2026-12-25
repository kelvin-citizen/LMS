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
import { createServices } from "./index";

/** Same name the API uses for its session cookie. */
export const SESSION_COOKIE = "lms_session";

/**
 * The API's address as the Next.js server sees it. API_URL can point at an internal address in
 * production; otherwise it is the same as the browser's.
 */
const SERVER_API_URL = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

/** An ApiClient that sends the signed-in person's session token as a Bearer header. */
export async function getServerApi(): Promise<ApiClient> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return new ApiClient({ baseUrl: SERVER_API_URL, token });
}

/** Every service, acting as the person making the current request. */
export async function getServerServices() {
  return createServices(await getServerApi());
}
