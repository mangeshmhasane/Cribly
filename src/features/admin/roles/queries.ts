import "server-only";

import { db } from "@/server/db";
import { adminPermissionKeys, adminRolePermissions } from "@/server/auth/permissions";
import { adminRoleOptions } from "./admin-role-labels";

export async function getAdminRolesData() {
  const [admins, auditLogs] = await Promise.all([
    db.adminUser.findMany({
      orderBy: [
        { role: "asc" },
        { status: "asc" },
        { email: "asc" },
      ],
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    db.auditLog.findMany({
      where: {
        entityType: "AdminUser",
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 8,
      select: {
        id: true,
        action: true,
        entityId: true,
        metadata: true,
        createdAt: true,
        adminUser: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    }),
  ]);

  return {
    admins,
    auditLogs,
    roleSummaries: adminRoleOptions.map((role) => ({
      role,
      adminCount: admins.filter((admin) => admin.role === role).length,
      permissionCount: adminRolePermissions[role].length,
      permissions: adminRolePermissions[role],
    })),
    stats: {
      totalAdmins: admins.length,
      activeAdmins: admins.filter((admin) => admin.status === "ACTIVE").length,
      superAdmins: admins.filter((admin) => admin.role === "SUPER_ADMIN").length,
      totalPermissions: adminPermissionKeys.length,
    },
  };
}
