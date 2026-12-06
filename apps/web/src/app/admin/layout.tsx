import type { Metadata } from "next";
import PortalShell from "@/components/admin/PortalShell";
import { adminNav } from "@/utils/admin-data";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin | Child Time Preparatory" },
  robots: { index: false, follow: false },
};

// Admin portal shell. UI only for now: no auth guard and no API calls.
// TODO: protect this segment once apps/api has authentication.
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <PortalShell
      label="Admin portal"
      homeHref="/admin"
      nav={adminNav}
      user={{ name: "Mr. Isaac Annan", role: "Administrator" }}
      searchPlaceholder="Search students, staff, receipts…"
    >
      {children}
    </PortalShell>
  );
}
