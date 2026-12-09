import type { Metadata } from "next";
import { RequirePermission } from "@/components/admin/data/RequirePermission";
import StaffMemberScreen from "@/components/admin/screens/StaffMemberScreen";

export const metadata: Metadata = { title: "Staff" };

// Loads in the browser through the query cache (components/admin/data); the API checks the permission too.
export default async function StaffMemberPage(props: PageProps<"/admin/staff/[id]">) {
  const { id } = await props.params;
  return (
    <RequirePermission permission="staff">
      <StaffMemberScreen id={id} />
    </RequirePermission>
  );
}
