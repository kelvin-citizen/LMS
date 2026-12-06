import type { Metadata } from "next";
import AnnouncementsView from "@/components/admin/views/AnnouncementsView";

export const metadata: Metadata = { title: "Announcements" };

export default function AnnouncementsPage() {
  return <AnnouncementsView />;
}
