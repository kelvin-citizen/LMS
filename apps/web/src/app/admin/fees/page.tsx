import type { Metadata } from "next";
import FeesView from "@/components/admin/views/FeesView";

export const metadata: Metadata = { title: "Fees" };

export default function FeesPage() {
  return <FeesView />;
}
