import type { Metadata } from "next";
import AdmissionsView from "@/components/admin/views/AdmissionsView";

export const metadata: Metadata = { title: "Admissions" };

export default function AdmissionsPage() {
  return <AdmissionsView />;
}
