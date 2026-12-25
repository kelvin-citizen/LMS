/**
 * Public website content managed in the admin portal: news posts (Admin › Website news), public
 * calendar events (Admin › Website news › Calendar) and the school's contact details (Admin ›
 * Settings). Server Components only.
 *
 * Responses are cached for 60 seconds, so the site stays fast and does not wake the database on
 * every visit: an admin change shows on the website within a minute. When the API cannot be
 * reached, each read gives null and the page falls back to its built-in content.
 */
import { cache } from "react";
import { ApiClient } from "@/services/api/api-client";
import { SERVER_API_URL } from "@/services/api/server-api-url";
import { PublicService } from "@/services/public";
import type { ContactInfo } from "@/types/home";
import { contact as builtInContact } from "@/utils/home-content";

// No usable server URL (see server-api-url.ts): every read gives null and pages use built-in content.
const site = SERVER_API_URL ? new PublicService(new ApiClient({ baseUrl: SERVER_API_URL, revalidate: 60 })) : null;

/** Published posts, newest first (featured posts lead). */
export const getNews = cache(async (limit?: number) => (site ? site.news({ limit }).catch(() => null) : null));

/** One published post; null when it does not exist, is not published yet, or the API is down. */
export const getNewsPost = cache(async (slug: string) => (site ? site.newsPost(slug).catch(() => null) : null));

/** Public calendar events still running today or later. */
export const getUpcomingEvents = cache(async () =>
  site ? site.events({ from: new Date().toISOString().slice(0, 10) }).catch(() => null) : null,
);

/**
 * The website's contact details: the office phone, email and address from Admin › Settings where
 * they are filled in, otherwise the built-in ones. Admissions phone, GPS, postal address and hours
 * are not in Settings yet, so they always come from utils/home-content.ts.
 */
export const getContact = cache(async (): Promise<ContactInfo> => {
  const school = site ? await site.school().catch(() => null) : null;
  return {
    ...builtInContact,
    phone: school?.officePhone?.trim() || builtInContact.phone,
    email: school?.officeEmail?.trim() || builtInContact.email,
    address: school?.address?.trim() || builtInContact.address,
  };
});
