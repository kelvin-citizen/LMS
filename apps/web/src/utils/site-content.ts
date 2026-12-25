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
import { PublicService } from "@/services/public";
import type { ContactInfo } from "@/types/home";
import { contact as builtInContact } from "@/utils/home-content";

const SERVER_API_URL = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";
const site = new PublicService(new ApiClient({ baseUrl: SERVER_API_URL, revalidate: 60 }));

/** Published posts, newest first (featured posts lead). */
export const getNews = cache((limit?: number) => site.news({ limit }).catch(() => null));

/** One published post; null when it does not exist, is not published yet, or the API is down. */
export const getNewsPost = cache((slug: string) => site.newsPost(slug).catch(() => null));

/** Public calendar events still running today or later. */
export const getUpcomingEvents = cache(() => site.events({ from: new Date().toISOString().slice(0, 10) }).catch(() => null));

/**
 * The website's contact details: the office phone, email and address from Admin › Settings where
 * they are filled in, otherwise the built-in ones. Admissions phone, GPS, postal address and hours
 * are not in Settings yet, so they always come from utils/home-content.ts.
 */
export const getContact = cache(async (): Promise<ContactInfo> => {
  const school = await site.school().catch(() => null);
  return {
    ...builtInContact,
    phone: school?.officePhone?.trim() || builtInContact.phone,
    email: school?.officeEmail?.trim() || builtInContact.email,
    address: school?.address?.trim() || builtInContact.address,
  };
});
