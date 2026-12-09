import type { Metadata } from "next";
import DashboardScreen from "@/components/admin/screens/DashboardScreen";

export const metadata: Metadata = { title: "Dashboard" };

// The data loads in the browser through the query cache (components/admin/data).
export default async function DashboardPage(props: PageProps<"/admin">) {
  const { denied } = await props.searchParams;
  return <DashboardScreen denied={!!denied} />;
}
