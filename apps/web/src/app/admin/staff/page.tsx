import type { Metadata } from "next";
import { RequirePermission } from "@/components/admin/data/RequirePermission";
import StaffScreen from "@/components/admin/screens/StaffScreen";
import type { StaffRole } from "@/types/api";

export const metadata: Metadata = { title: "Staff" };

const ROLES: StaffRole[] = ["admin", "head_teacher", "teacher", "accountant", "support"];

// Filters live in the URL (?role, q); the data loads in the browser through the query cache.
export default async function StaffPage(props: PageProps<"/admin/staff">) {
  const { role: roleParam, q: qParam } = await props.searchParams;
  const role = ROLES.find((r) => r === roleParam);
  const q = typeof qParam === "string" ? qParam.trim() : "";
  return (
    <RequirePermission permission="staff">
      <StaffScreen role={role} q={q} />
    </RequirePermission>
  );
}
