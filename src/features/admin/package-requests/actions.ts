"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentAdminUser } from "@/server/auth/current-admin";
import { db } from "@/server/db";
import { ownerPackagePlanConfig } from "@/features/owner/packages/package-plans";

export type AdminPackageRequestActionState = {
  ok: boolean;
  message: string;
};

const reviewPackageRequestSchema = z.object({
  requestId: z.string().min(1),
  decision: z.enum(["APPROVED", "REJECTED"]),
  adminNote: z
    .string()
    .trim()
    .max(500, "Admin note should be 500 characters or less.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
});

function getText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function reviewAdminPackageRequest(
  _previousState: AdminPackageRequestActionState,
  formData: FormData,
): Promise<AdminPackageRequestActionState> {
  const admin = await getCurrentAdminUser();

  if (!admin) {
    return {
      ok: false,
      message: "No active admin user is available for this session.",
    };
  }

  const parsed = reviewPackageRequestSchema.safeParse({
    requestId: getText(formData, "requestId"),
    decision: getText(formData, "decision"),
    adminNote: getText(formData, "adminNote"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.flatten().formErrors[0] ?? "Please check package review.",
    };
  }

  const request = await db.ownerPackageRequest.findUnique({
    where: {
      id: parsed.data.requestId,
    },
    select: {
      id: true,
      ownerId: true,
      requestedPlan: true,
      currentPlan: true,
      status: true,
    },
  });

  if (!request) {
    return {
      ok: false,
      message: "Package request not found.",
    };
  }

  if (request.status !== "PENDING") {
    return {
      ok: false,
      message: "This package request is already reviewed.",
    };
  }

  const requestedConfig = ownerPackagePlanConfig[request.requestedPlan];

  await db.$transaction(async (tx) => {
    await tx.ownerPackageRequest.update({
      where: {
        id: request.id,
      },
      data: {
        status: parsed.data.decision,
        adminNote: parsed.data.adminNote ?? null,
        reviewedById: admin.id,
        reviewedAt: new Date(),
      },
    });

    if (parsed.data.decision === "APPROVED") {
      await tx.ownerProfile.update({
        where: {
          id: request.ownerId,
        },
        data: {
          plan: request.requestedPlan,
          propertyLimit: requestedConfig.propertyLimit,
          whatsappLeadAccess: requestedConfig.whatsappLeadAccess,
          leadExportAccess: requestedConfig.leadExportAccess,
          planStartedAt: new Date(),
          planExpiresAt: null,
        },
      });
    }

    await tx.auditLog.create({
      data: {
        actorType: "ADMIN",
        actorId: admin.id,
        adminUserId: admin.id,
        action: "OWNER_PACKAGE_REQUEST_REVIEWED",
        entityType: "OwnerPackageRequest",
        entityId: request.id,
        metadata: {
          ownerId: request.ownerId,
          currentPlan: request.currentPlan,
          requestedPlan: request.requestedPlan,
          decision: parsed.data.decision,
        },
      },
    });
  });

  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/owners");
  revalidatePath("/admin/owners/package-requests");
  revalidatePath(`/admin/owners/${request.ownerId}`);
  revalidatePath("/owner/packages");
  revalidatePath("/owner/profile");

  return {
    ok: true,
    message:
      parsed.data.decision === "APPROVED"
        ? "Package request approved and owner rights updated."
        : "Package request rejected.",
  };
}
