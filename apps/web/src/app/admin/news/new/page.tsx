import type { Metadata } from "next";
import NewsEditorView from "@/components/admin/views/NewsEditorView";

export const metadata: Metadata = { title: "New post" };

export default function NewPostPage() {
  return <NewsEditorView />;
}
