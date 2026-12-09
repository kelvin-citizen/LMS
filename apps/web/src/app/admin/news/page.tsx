import type { Metadata } from "next";
import { RequirePermission } from "@/components/admin/data/RequirePermission";
import NewsListScreen from "@/components/admin/screens/NewsListScreen";
import type { NewsStatus } from "@/types/api";

export const metadata: Metadata = { title: "Website news" };

const STATUSES: NewsStatus[] = ["published", "scheduled", "draft"];

// Filters live in the URL (?tab, status, q); the data loads in the browser through the query cache.
export default async function NewsPage(props: PageProps<"/admin/news">) {
  const sp = await props.searchParams;
  const tab = sp.tab === "events" ? "events" : "posts";
  const status = STATUSES.includes(sp.status as NewsStatus) ? (sp.status as NewsStatus) : undefined;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  return (
    <RequirePermission permission="news">
      <NewsListScreen tab={tab} status={status} q={q} />
    </RequirePermission>
  );
}
