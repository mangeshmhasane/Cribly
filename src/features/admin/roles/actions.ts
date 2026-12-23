"use server";

import { revalidatePath } from "next/cache";
import type { AccountStatus, AdminRole } from "@prisma/client";
import { z } from "zod";
import { requireAdminPermission } from "@/server/auth/current-admin";
import { hashPassword } from "@/server/auth/password";
import { authenticate } from "@/server/auth/credentials";
import { db } from "@/server/db";
import { adminRoleOptions } from "./admin-role-labels";

const accountStatusOptions: AccountStatus[] = ["ACTIVE", "INACTIVE", "SUSPENDED"];

const createAdminSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(16).max(80),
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

export async function resetPortalPasswordAction(formData: FormData) {
  const actor = await requireAdminPermission("admin.roles.manage");
  const input = z.object({
    role: z.enum(["admin", "owner"]),
    email: z.string().trim().email().toLowerCase().max(254),
    password: z.string().min(16).max(80),
    confirmPassword: z.string(),
    actorPassword: z.string().min(1).max(80),
    ticket: z.string().trim().min(8).max(100),
  }).safeParse({
    role: getText(formData, "role"), email: getText(formData, "email"),
    password: getText(formData, "password"), confirmPassword: getText(formData, "confirmPassword"),
    actorPassword: getText(formData, "actorPassword"), ticket: getText(formData, "ticket"),
  });
  if (!input.success || input.data.password !== input.data.confirmPassword) return;
  const verified = await authenticate("admin", actor.email, input.data.actorPassword);
  if (!verified || verified.subjectId !== actor.id) return;
  const replacement = await hashPassword(input.data.password);
  await db.$transaction(async (tx) => {
    const actorLock = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT id FROM admin_users WHERE id = ${actor.id} FOR UPDATE`;
    if (actorLock.length !== 1) return;
    const currentActor = await tx.adminUser.findUnique({ where: { id: actor.id } });
    if (!currentActor || currentActor.status !== "ACTIVE" || currentActor.role !== "SUPER_ADMIN" ||
        currentActor.passwordHash !== verified.passwordHash) return;
    let subjectId: string;
    if (input.data.role === "admin") {
      const target = await tx.adminUser.findUnique({ where: { email: input.data.email }, select: { id: true } });
      if (!target) return;
      await tx.adminUser.update({ where: { id: target.id }, data: { passwordHash: replacement } });
      subjectId = target.id;
    } else {
      const target = await tx.user.findUnique({ where: { email: input.data.email },
        select: { id: true, role: true, ownerProfile: { select: { id: true } } } });
      if (!target || target.role !== "OWNER" || !target.ownerProfile) return;
      const changed = await tx.user.updateMany({
        where: { id: target.id, role: "OWNER" }, data: { passwordHash: replacement },
      });
      if (changed.count !== 1) return;
      subjectId = target.ownerProfile.id;
    }
    await tx.authSession.updateMany({
      where: { role: input.data.role, subjectId, revokedAt: null }, data: { revokedAt: new Date() },
    });
    await tx.auditLog.create({ data: {
      actorType: "ADMIN", actorId: actor.id, adminUserId: actor.id,
      action: "PORTAL_PASSWORD_RESET", entityType: input.data.role === "admin" ? "AdminUser" : "OwnerProfile",
      entityId: subjectId, metadata: { ticket: input.data.ticket },
    } });
  });
  revalidateAdminRoles();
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
      passwordHash: await hashPassword(parsed.data.password),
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

  await db.$transaction(async (tx) => {
    await tx.adminUser.update({
      where: { id: existing.id },
      data: { role: parsed.data.role, status: parsed.data.status },
    });
    if (parsed.data.status !== "ACTIVE" || parsed.data.role !== existing.role) {
      await tx.authSession.updateMany({
        where: { role: "admin", subjectId: existing.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    await tx.auditLog.create({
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
  });

  revalidateAdminRoles();
}
