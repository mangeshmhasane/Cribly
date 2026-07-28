"use server";

import { revalidatePath } from "next/cache";
import type { AccountStatus, AdminRole } from "@prisma/client";
import { z } from "zod";
import { requireAdminPermission } from "@/server/auth/current-admin";
import { hashPassword } from "@/server/auth/password";
import { db } from "@/server/db";
import { adminRoleOptions } from "./admin-role-labels";

const accountStatusOptions: AccountStatus[] = ["ACTIVE", "INACTIVE", "SUSPENDED"];

const createAdminSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(80),
  role: z.enum(adminRoleOptions as [AdminRole, ...AdminRole[]]),
});

const updateAdminSchema = z.object({
  adminId: z.string().min(1),
  role: z.enum(adminRoleOptions as [AdminRole, ...AdminRole[]]),
  status: z.enum(accountStatusOptions as [AccountStatus, ...AccountStatus[]]),
});

function getText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function revalidateAdminRoles() {
  revalidatePath("/admin/modules/roles");
  revalidatePath("/admin/history");
}

export async function createAdminUserAction(formData: FormData) {
  const actor = await requireAdminPermission("admin.roles.manage");
  const parsed = createAdminSchema.safeParse({
    name: getText(formData, "name"),
    email: getText(formData, "email"),
    password: getText(formData, "password"),
    role: getText(formData, "role"),
  });

  if (!parsed.success) {
    return;
  }

  const admin = await db.adminUser.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash: hashPassword(parsed.data.password),
      role: parsed.data.role,
      status: "ACTIVE",
    },
    select: {
      id: true,
      email: true,
      role: true,
    },
  });

  await db.auditLog.create({
    data: {
      actorType: "ADMIN",
      actorId: actor.id,
      adminUserId: actor.id,
      action: "ADMIN_USER_CREATED",
      entityType: "AdminUser",
      entityId: admin.id,
      metadata: {
        email: admin.email,
        role: admin.role,
      },
    },
  });

  revalidateAdminRoles();
}

export async function updateAdminUserRoleAction(formData: FormData) {
  const actor = await requireAdminPermission("admin.roles.manage");
  const parsed = updateAdminSchema.safeParse({
    adminId: getText(formData, "adminId"),
    role: getText(formData, "role"),
    status: getText(formData, "status"),
  });

  if (!parsed.success) {
    return;
  }

  const existing = await db.adminUser.findUnique({
    where: {
      id: parsed.data.adminId,
    },
    select: {
      id: true,
      email: true,
      role: true,
      status: true,
    },
  });

  if (!existing) {
    return;
  }

  if (existing.id === actor.id && parsed.data.status !== "ACTIVE") {
    return;
  }

  const superAdminCount = await db.adminUser.count({
    where: {
      role: "SUPER_ADMIN",
      status: "ACTIVE",
    },
  });

  if (
    existing.role === "SUPER_ADMIN" &&
    existing.status === "ACTIVE" &&
    (parsed.data.role !== "SUPER_ADMIN" || parsed.data.status !== "ACTIVE") &&
    superAdminCount <= 1
  ) {
    return;
  }

  await db.adminUser.update({
    where: {
      id: existing.id,
    },
    data: {
      role: parsed.data.role,
      status: parsed.data.status,
    },
  });

  await db.auditLog.create({
    data: {
      actorType: "ADMIN",
      actorId: actor.id,
      adminUserId: actor.id,
      action: "ADMIN_ROLE_UPDATED",
      entityType: "AdminUser",
      entityId: existing.id,
      metadata: {
        previous: existing,
        next: parsed.data,
      },
    },
  });

  revalidateAdminRoles();
}
