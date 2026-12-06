import type { Metadata } from "next";
import LessonPlansView from "@/components/admin/views/LessonPlansView";

export const metadata: Metadata = { title: "Lesson plans" };

// Lesson plans go to the head teacher for approval. Notes for learners are under Weekly notes.
export default function LessonPlansPage() {
  return <LessonPlansView />;
}
