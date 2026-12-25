import type { Metadata } from "next";
import { RequirePermission } from "@/components/admin/data/RequirePermission";
import StudentEditScreen from "@/components/admin/screens/StudentEditScreen";

export const metadata: Metadata = { title: "Edit student" };

export default async function EditStudentPage(props: PageProps<"/admin/students/[id]/edit">) {
  const { id } = await props.params;
  return (
    <RequirePermission permission="students">
      <StudentEditScreen id={id} />
    </RequirePermission>
  );
}
