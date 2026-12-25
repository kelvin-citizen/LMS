import type { Metadata } from "next";
import PortalShell from "@/components/admin/PortalShell";
import { currentTeacher, staffNav, staffNotifications } from "@/utils/staff-data";

export const metadata: Metadata = {
  title: { default: "Staff", template: "%s · Staff | Child Time Preparatory" },
  robots: { index: false, follow: false },
};

// Staff (teacher) portal. UI only for now: the signed-in teacher is sample data.
// TODO: protect this segment and load the teacher from the session once auth exists.
export default function StaffLayout({ children }: LayoutProps<"/staff">) {
  return (
    <PortalShell
      label="Staff portal"
      homeHref="/staff"
      nav={staffNav}
      user={{ name: currentTeacher.name, role: currentTeacher.subjects.join(", ") || currentTeacher.role }}
      notifications={staffNotifications}
    >
      {children}
    </PortalShell>
  );
}
