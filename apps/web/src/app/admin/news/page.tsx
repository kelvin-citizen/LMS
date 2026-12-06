import type { Metadata } from "next";
import NewsListView from "@/components/admin/views/NewsListView";

export const metadata: Metadata = { title: "Website news" };

export default function NewsPage() {
  return <NewsListView />;
}
