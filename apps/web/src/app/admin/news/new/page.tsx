import type { Metadata } from "next";
import { RequirePermission } from "@/components/admin/data/RequirePermission";
import NewsEditorScreen from "@/components/admin/screens/NewsEditorScreen";

export const metadata: Metadata = { title: "New post" };

export default function NewPostPage() {
  return (
    <RequirePermission permission="news">
      <NewsEditorScreen />
    </RequirePermission>
  );
}
