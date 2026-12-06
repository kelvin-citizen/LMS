import type { Metadata } from "next";
import StudentsView from "@/components/admin/views/StudentsView";

export const metadata: Metadata = { title: "Students" };

export default async function StudentsPage(props: PageProps<"/admin/students">) {
  const { new: openNew, class: classId } = await props.searchParams;
  return <StudentsView openNew={openNew === "1"} initialClass={typeof classId === "string" ? classId : "all"} />;
}
