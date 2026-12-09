import type { Metadata } from "next";
import SearchScreen from "@/components/admin/screens/SearchScreen";

export const metadata: Metadata = { title: "Search" };

export default async function SearchPage(props: PageProps<"/admin/search">) {
  const { q: raw } = await props.searchParams;
  const q = (typeof raw === "string" ? raw : "").trim();
  return <SearchScreen q={q} />;
}
