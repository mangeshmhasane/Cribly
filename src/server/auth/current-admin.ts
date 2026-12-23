import "server-only";
import { redirect } from "next/navigation";
import { readSession } from "@/server/auth/session";
import { db } from "@/server/db";
import { hasAdminPermission, type AdminPermission } from "./permissions";

export async function getCurrentAdminUser() {
  const session = await readSession("admin");

  if (session?.role === "admin") {
    const admin = await db.adminUser.findUnique({
      where: {
        id: session.subjectId,
      },
    });
    return admin?.status === "ACTIVE" ? admin : null;
  }

  return null;
}

export async function requireCurrentAdminUser() {
  const admin = await getCurrentAdminUser();

  if (!admin) {
    redirect("/admin/login");
  }

  return admin;
}

export async function requireAdminPermission(permission: AdminPermission) {
  const admin = await requireCurrentAdminUser();

  if (!hasAdminPermission(admin.role, permission)) {
    redirect("/admin/dashboard?error=permission");
  }

  return admin;
}
