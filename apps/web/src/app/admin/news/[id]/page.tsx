import type { Metadata } from "next";
import { RequirePermission } from "@/components/admin/data/RequirePermission";
import NewsEditorScreen from "@/components/admin/screens/NewsEditorScreen";

export const metadata: Metadata = { title: "Post" };

// Loads in the browser through the query cache (components/admin/data); the API checks the permission too.
export default async function EditPostPage(props: PageProps<"/admin/news/[id]">) {
  const { id } = await props.params;
  return (
    <RequirePermission permission="news">
      <NewsEditorScreen id={id} />
    </RequirePermission>
  );
}
