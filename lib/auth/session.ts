import { getServerSession } from "next-auth";
import { authOptions, hasPermission } from "@/lib/auth/options";
import type { PermissionKey } from "@/lib/constants";
import { redirect } from "next/navigation";

export async function getSession() {
  try {
    return await getServerSession(authOptions);
  } catch {
    return null;
  }
}

export async function requireSession() {
  const session = await getSession();
  if (!session?.user) redirect("/admin/login");
  return session;
}

export async function requirePermission(permission: PermissionKey | PermissionKey[]) {
  const session = await requireSession();
  const user = session.user as { permissions?: string[] };
  if (!hasPermission(user.permissions, permission)) {
    redirect("/admin?error=forbidden");
  }
  return session;
}
