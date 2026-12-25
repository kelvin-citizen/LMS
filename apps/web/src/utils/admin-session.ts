/**
 * The signed-in admin for the current request, read once by the admin layout. Pages below it load
 * their data in the browser (components/admin/data) and check permissions with <RequirePermission>.
 *
 *   const { me, admin } = await getAdminSession();
 *   const page = await admin.students.list({ classId });
 *
 * Not signed in → /auth/login. Signed in to another portal (a teacher, a learner) → their portal.
 * Wrapped in React's cache(), so the layout and the page share one lookup per request.
 */
import { redirect } from "next/navigation";
import { cache } from "react";
import { ApiError } from "@/services";
import { getServerServices } from "@/services/server";
import type { Me, Permission } from "@/types/api";

export const getAdminSession = cache(async () => {
  const services = await getServerServices();
  let me: Me;
  try {
    me = await services.auth.me();
  } catch (error) {
    if (error instanceof ApiError && error.isUnauthorized) redirect("/auth/login?next=/admin");
    throw error;
  }
  if (me.portal !== "/admin") redirect(me.portal);
  return { me, admin: services.admin, services };
});

/** Can this admin open the area? Administrators can open everything. */
export const hasPermission = (me: Me, permission: Permission) => me.permissions === "all" || me.permissions.includes(permission);
