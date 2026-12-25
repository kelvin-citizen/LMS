import type { Metadata } from "next";
import { RequirePermission } from "@/components/admin/data/RequirePermission";
import FeesScreen from "@/components/admin/screens/FeesScreen";

export const metadata: Metadata = { title: "Fees" };

const one = (v: string | string[] | undefined) => (typeof v === "string" && v.trim() ? v.trim() : undefined);

// Filters live in the URL (?tab, class, q, page, student); the data loads in the browser through the query cache.
export default async function FeesPage(props: PageProps<"/admin/fees">) {
  const params = await props.searchParams;
  const tab = params.tab === "payments" ? "payments" : "balances";
  return (
    <RequirePermission permission="fees">
      <FeesScreen
        tab={tab}
        classId={one(params.class)}
        q={one(params.q)}
        page={Math.max(1, Number(one(params.page)) || 1)}
        studentId={one(params.student)}
      />
    </RequirePermission>
  );
}
