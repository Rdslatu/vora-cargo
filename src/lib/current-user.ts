import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";
import { ALL_PERMISSION_KEYS, hasPermission, parsePermissions, type PermissionKey } from "@/lib/permissions";

export type CurrentUser = {
  id: number;
  name: string;
  email: string;
  roleId: number;
  roleName: string;
  permissions: PermissionKey[];
};

/**
 * Loads the signed-in admin user (with their role's permissions) for this request.
 * Cached per request so the layout and the page share one DB query.
 * Returns null when there is no valid session or the user was deactivated/deleted.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.id },
    include: { role: true },
  });
  if (!user || !user.active) return null;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    roleId: user.roleId,
    roleName: user.role.name,
    // The system Administrator role always has every permission, including keys added
    // after the role was stored (new pages don't need a re-save of the role).
    permissions: user.role.isSystem ? [...ALL_PERMISSION_KEYS] : parsePermissions(user.role.permissions),
  };
});

/** For pages: redirects to login when signed out, to /admin/forbidden when lacking access. */
export async function requirePermission(key: PermissionKey): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (!hasPermission(user.permissions, key)) redirect(`/admin/forbidden?need=${key}`);
  return user;
}

/** For server actions: throws instead of redirecting. */
export async function assertPermission(key: PermissionKey): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new Error("Not signed in.");
  if (!hasPermission(user.permissions, key)) throw new Error(`You don't have access to "${key}".`);
  return user;
}
