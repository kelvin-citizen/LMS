import type { Metadata } from "next";
import { RequirePermission } from "@/components/admin/data/RequirePermission";
import StudentScreen from "@/components/admin/screens/StudentScreen";

export const metadata: Metadata = { title: "Student" };

// Loads in the browser through the query cache (components/admin/data); the API checks the permission too.
export default async function StudentPage(props: PageProps<"/admin/students/[id]">) {
  const { id } = await props.params;
  return (
    <RequirePermission permission="students">
      <StudentScreen id={id} />
    </RequirePermission>
  );
}
