import type { Metadata } from "next";
import { RequirePermission } from "@/components/admin/data/RequirePermission";
import ClassScreen from "@/components/admin/screens/ClassScreen";

export const metadata: Metadata = { title: "Class" };

// Loads in the browser through the query cache (components/admin/data); the API checks the permission too.
export default async function ClassPage(props: PageProps<"/admin/classes/[id]">) {
  const { id } = await props.params;
  return (
    <RequirePermission permission="students">
      <ClassScreen id={id} />
    </RequirePermission>
  );
}
