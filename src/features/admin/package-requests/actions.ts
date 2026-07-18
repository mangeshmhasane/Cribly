"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentAdminUser } from "@/server/auth/current-admin";
import { db } from "@/server/db";
import {
  billingCycles,
  calculatePackageAmount,
  discountTypes,
  getPlanExpiryDate,
  ownerPackagePlanConfig,
} from "@/features/owner/packages/package-plans";

export type AdminPackageRequestActionState = {
  ok: boolean;
  message: string;
};

const reviewPackageRequestSchema = z.object({
  requestId: z.string().min(1),
  decision: z.enum(["APPROVED", "REJECTED"]),
  billingCycle: z.enum(billingCycles),
  discountType: z.enum(discountTypes),
  discountValue: z.coerce.number().int().min(0).max(1000000),
  discountNote: z
    .string()
    .trim()
    .max(200, "Discount note should be 200 characters or less.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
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
    billingCycle: getText(formData, "billingCycle"),
    discountType: getText(formData, "discountType"),
    discountValue: getText(formData, "discountValue"),
    discountNote: getText(formData, "discountNote"),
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
      billingCycle: true,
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
  const startsAt = new Date();
  const expiresAt =
    parsed.data.decision === "APPROVED" && request.requestedPlan !== "FREE"
      ? getPlanExpiryDate(startsAt, parsed.data.billingCycle)
      : null;
  const amount = calculatePackageAmount({
    plan: request.requestedPlan,
    billingCycle: parsed.data.billingCycle,
    discountType: parsed.data.discountType,
    discountValue: parsed.data.discountValue,
  });

  await db.$transaction(async (tx) => {
    await tx.ownerPackageRequest.update({
      where: {
        id: request.id,
      },
      data: {
        status: parsed.data.decision,
        billingCycle: parsed.data.billingCycle,
        baseAmount: amount.baseAmount,
        discountType: parsed.data.discountType,
        discountValue: parsed.data.discountValue,
        discountAmount: amount.discountAmount,
        finalAmount: amount.finalAmount,
        discountNote: parsed.data.discountNote ?? null,
        startsAt: parsed.data.decision === "APPROVED" ? startsAt : null,
        expiresAt,
        adminNote: parsed.data.adminNote ?? null,
        reviewedById: admin.id,
        reviewedAt: startsAt,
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
          billingCycle: parsed.data.billingCycle,
          planBaseAmount: amount.baseAmount,
          planDiscountAmount: amount.discountAmount,
          planFinalAmount: amount.finalAmount,
          discountType: parsed.data.discountType,
          discountValue: parsed.data.discountValue,
          discountNote: parsed.data.discountNote ?? null,
          planStartedAt: startsAt,
          planExpiresAt: expiresAt,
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
          billingCycle: parsed.data.billingCycle,
          baseAmount: amount.baseAmount,
          discountAmount: amount.discountAmount,
          finalAmount: amount.finalAmount,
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
