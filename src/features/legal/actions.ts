"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminPermission } from "@/server/auth/current-admin";
import { db } from "@/server/db";

const legalPolicySchema = z.object({
  policyId: z.string().min(1),
  title: z.string().trim().min(3).max(140),
  description: z.string().trim().min(10).max(500),
  audience: z.enum(["USERS", "OWNERS", "BOTH"]),
  content: z.string().trim().min(50).max(30000),
  changeNote: z.string().trim().max(300).optional(),
  actionType: z.enum(["SAVE_DRAFT", "PUBLISH", "DEACTIVATE"]),
});

function getText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function nullableText(value: string | undefined) {
  return value && value.length > 0 ? value : null;
}

function revalidateLegalPaths(routePath: string) {
  revalidatePath(routePath);
  revalidatePath("/");
  revalidatePath("/admin/modules/legal");
  revalidatePath("/admin/modules/content");
  revalidatePath("/admin/history");
}

export async function updateLegalPolicyAction(formData: FormData) {
  const admin = await requireAdminPermission("admin.cms.manage");
  const parsed = legalPolicySchema.safeParse({
    policyId: getText(formData, "policyId"),
    title: getText(formData, "title"),
    description: getText(formData, "description"),
    audience: getText(formData, "audience"),
    content: getText(formData, "content"),
    changeNote: getText(formData, "changeNote"),
    actionType: getText(formData, "actionType"),
  });

  if (!parsed.success) {
    return;
  }

  const existing = await db.legalPolicy.findUnique({
    where: {
      id: parsed.data.policyId,
    },
    select: {
      id: true,
      routePath: true,
      status: true,
      _count: {
        select: {
          versions: true,
        },
      },
    },
  });

  if (!existing) {
    return;
  }

  const status =
    parsed.data.actionType === "PUBLISH"
      ? "PUBLISHED"
      : parsed.data.actionType === "DEACTIVATE"
        ? "INACTIVE"
        : "DRAFT";
  const publishedAt = status === "PUBLISHED" ? new Date() : null;
  const version = existing._count.versions + 1;

  const updated = await db.$transaction(async (tx) => {
    const policy = await tx.legalPolicy.update({
      where: {
        id: existing.id,
      },
      data: {
        title: parsed.data.title,
        description: parsed.data.description,
        audience: parsed.data.audience,
        content: parsed.data.content,
        status,
        publishedAt,
        updatedById: admin.id,
      },
      select: {
        id: true,
        key: true,
        title: true,
        routePath: true,
        status: true,
      },
    });

    await tx.legalPolicyVersion.create({
      data: {
        policyId: policy.id,
        version,
        title: parsed.data.title,
        description: parsed.data.description,
        audience: parsed.data.audience,
        status,
        content: parsed.data.content,
        changeNote: nullableText(parsed.data.changeNote),
        publishedAt,
        createdById: admin.id,
      },
    });

    await tx.auditLog.create({
      data: {
        actorType: "ADMIN",
        actorId: admin.id,
        adminUserId: admin.id,
        action: `LEGAL_POLICY_${parsed.data.actionType}`,
        entityType: "LegalPolicy",
        entityId: policy.id,
        metadata: {
          key: policy.key,
          title: policy.title,
          status: policy.status,
          version,
        },
      },
    });

    return policy;
  });

  revalidateLegalPaths(updated.routePath);
}
