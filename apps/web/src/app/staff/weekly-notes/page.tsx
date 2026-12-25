import type { Metadata } from "next";
import WeeklyNotesView from "@/components/admin/views/WeeklyNotesView";

export const metadata: Metadata = { title: "Weekly notes" };

export default function WeeklyNotesPage() {
  return <WeeklyNotesView />;
}
