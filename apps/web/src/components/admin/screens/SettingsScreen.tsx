"use client";

import { useQuery } from "@tanstack/react-query";
import { useAdminMe } from "@/components/admin/data/AdminProviders";
import { adminQuery } from "@/components/admin/data/admin-query";
import { Loaded } from "@/components/admin/data/Loaded";
import { FormSkeleton } from "@/components/admin/data/Skeletons";
import SettingsView, { type SettingsSection } from "@/components/admin/views/SettingsView";

export default function SettingsScreen({ section }: { section: SettingsSection }) {
  const me = useAdminMe();
  const settings = useQuery(adminQuery("settings", "get"));
  const years = useQuery(adminQuery("settings", "academicYears"));
  const roles = useQuery(adminQuery("settings", "roles"));
  const accounts = useQuery(adminQuery("settings", "accounts"));

  return (
    <Loaded queries={{ settings, years, roles, accounts }} fallback={<FormSkeleton />}>
      {(d) => (
        <SettingsView
          section={section}
          settings={d.settings}
          years={d.years}
          roles={d.roles}
          accounts={d.accounts}
          canEditRoles={me.role === "admin"}
        />
      )}
    </Loaded>
  );
}
