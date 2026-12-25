import type { Metadata } from "next";
import { RequirePermission } from "@/components/admin/data/RequirePermission";
import SettingsScreen from "@/components/admin/screens/SettingsScreen";
import type { SettingsSection } from "@/components/admin/views/SettingsView";

export const metadata: Metadata = { title: "Settings" };

const SECTIONS: SettingsSection[] = ["school", "term", "access", "accounts", "notifications"];

// The section lives in the URL (?section); the data loads in the browser through the query cache.
export default async function SettingsPage(props: PageProps<"/admin/settings">) {
  const { section: raw } = await props.searchParams;
  const section = SECTIONS.includes(raw as SettingsSection) ? (raw as SettingsSection) : "school";
  return (
    <RequirePermission permission="settings">
      <SettingsScreen section={section} />
    </RequirePermission>
  );
}
