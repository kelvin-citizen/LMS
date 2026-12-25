import type { Metadata } from "next";
import MyClassView from "@/components/admin/views/MyClassView";
import { myClassId } from "@/utils/staff-data";

export const metadata: Metadata = { title: "My class" };

export default function MyClassPage() {
  return <MyClassView classId={myClassId} />;
}
