import type { Metadata } from "next";
import { RequirePermission } from "@/components/admin/data/RequirePermission";
import ReportCardScreen from "@/components/admin/screens/ReportCardScreen";

export const metadata: Metadata = { title: "Report card" };

export default async function ReportCardPage(props: PageProps<"/admin/students/[id]/report">) {
  const { id } = await props.params;
  return (
    <RequirePermission permission="results">
      <ReportCardScreen id={id} />
    </RequirePermission>
  );
}
