import type { Metadata } from "next";
import StaffProfileView from "@/components/admin/views/StaffProfileView";

export const metadata: Metadata = { title: "My profile" };

export default function ProfilePage() {
  return <StaffProfileView />;
}
