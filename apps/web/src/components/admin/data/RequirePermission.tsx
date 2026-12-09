"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import type { Permission } from "@/types/api";
import { useCan } from "./AdminProviders";

/** Sends the person to the dashboard when their role does not include this area. The API enforces it too. */
export function RequirePermission({ permission, children }: { permission: Permission; children: ReactNode }) {
  const allowed = useCan(permission);
  const router = useRouter();
  useEffect(() => {
    if (!allowed) router.replace("/admin?denied=1");
  }, [allowed, router]);
  return allowed ? <>{children}</> : null;
}
