import type { Metadata } from "next";
import PortalShell from "@/components/admin/PortalShell";
import { AdminProviders } from "@/components/admin/data/AdminProviders";
import { FetchingBar } from "@/components/admin/data/FetchingBar";
import type { AdminNavGroup, PortalNotification } from "@/types/admin";
import type { Me, Permission } from "@/types/api";
import { getAdminSession, hasPermission } from "@/utils/admin-session";
import { adminNav } from "@/utils/admin-data";
import { roleLabel } from "@/utils/labels";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin | Child Time Preparatory" },
  robots: { index: false, follow: false },
};

/** The permission each admin page needs (same as the API's @RequirePermission). */
const PAGE_PERMISSION: Record<string, Permission> = {
  "/admin/students": "students",
  "/admin/staff": "staff",
  "/admin/admissions": "students",
  "/admin/classes": "students",
  "/admin/timetable": "students",
  "/admin/attendance": "attendance",
  "/admin/results": "results",
  "/admin/lesson-plans": "lesson_plan_approval",
  "/admin/fees": "fees",
  "/admin/messages": "messages",
  "/admin/announcements": "messages",
  "/admin/news": "news",
  "/admin/settings": "settings",
};

/** Only the areas this person's role can open. */
function navFor(me: Me): AdminNavGroup[] {
  return adminNav
    .map((group) => ({
      ...group,
      items: group.items
        .map(({ badge: _sampleBadge, ...item }) => item)
        .filter((item) => !PAGE_PERMISSION[item.href] || hasPermission(me, PAGE_PERMISSION[item.href])),
    }))
    .filter((group) => group.items.length > 0);
}

// Every admin page needs a signed-in admin-portal user; getAdminSession() redirects otherwise.
// The layout checks the session once; the pages below load their data in the browser through the
// TanStack Query cache (components/admin/data), so moving between pages does not wait on the API.
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const { me, services } = await getAdminSession();
  const [bell, reference] = await Promise.all([
    services.notifications.list().catch(() => null),
    services.admin.reference.get().catch(() => null),
  ]);
  const notifications: PortalNotification[] = (bell?.items ?? []).map((n) => ({
    id: n.id,
    title: n.title,
    detail: n.detail ?? "",
    href: n.href,
    at: n.createdAt,
    unread: !n.readAt,
  }));
  const term = reference?.currentTerm ? `${reference.currentTerm.label} · ${reference.currentTerm.academicYear}` : "No current term";

  return (
    <AdminProviders me={me}>
      <FetchingBar />
      <PortalShell
        label="Admin portal"
        homeHref="/admin"
        nav={navFor(me)}
        user={{ name: me.name, role: roleLabel[me.role] }}
        searchPlaceholder="Search students, staff, receipts…"
        searchHref="/admin/search"
        notifications={notifications}
        term={term}
        live
      >
        {children}
      </PortalShell>
    </AdminProviders>
  );
}
