import type { Metadata } from "next";
import { RequirePermission } from "@/components/admin/data/RequirePermission";
import ClassesScreen from "@/components/admin/screens/ClassesScreen";

export const metadata: Metadata = { title: "Classes" };

// Loads in the browser through the query cache (components/admin/data); the API checks the permission too.
export default function ClassesPage() {
  return (
    <RequirePermission permission="students">
      <ClassesScreen />
    </RequirePermission>
  );
}
