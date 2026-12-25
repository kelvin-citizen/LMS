import type { Metadata } from "next";
import PortalShell from "@/components/admin/PortalShell";
import { currentStudent, studentClass, studentNav, studentNotifications } from "@/utils/student-data";

export const metadata: Metadata = {
  title: { default: "Student", template: "%s · Student | Child Time Preparatory" },
  robots: { index: false, follow: false },
};

// Student portal. UI only for now: the signed-in learner is sample data.
// TODO: protect this segment and load the learner from the session once auth exists.
export default function StudentLayout({ children }: LayoutProps<"/student">) {
  return (
    <PortalShell
      label="Student portal"
      homeHref="/student"
      nav={studentNav}
      user={{ name: `${currentStudent.firstName} ${currentStudent.lastName}`, role: studentClass.name }}
      notifications={studentNotifications}
    >
      {children}
    </PortalShell>
  );
}
