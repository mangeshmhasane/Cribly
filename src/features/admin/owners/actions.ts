"use server";

import { revalidatePath } from "next/cache";
import { getCurrentAdminUser } from "@/server/auth/current-admin";
import { db } from "@/server/db";
import { adminOwnerControlsSchema } from "./validation";

export type AdminOwnerActionState = {
  ok: boolean;
  message: string;
};

function getText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function updateAdminOwnerControls(
  _previousState: AdminOwnerActionState,
  formData: FormData,
): Promise<AdminOwnerActionState> {
  const admin = await getCurrentAdminUser();

  if (!admin) {
    return {
      ok: false,
      message: "No active admin user is available for this session.",
    };
  }

  const parsed = adminOwnerControlsSchema.safeParse({
    ownerId: getText(formData, "ownerId"),
    verificationStatus: getText(formData, "verificationStatus"),
    plan: getText(formData, "plan"),
    propertyLimit: getText(formData, "propertyLimit"),
    whatsappLeadAccess: getText(formData, "whatsappLeadAccess"),
    leadExportAccess: getText(formData, "leadExportAccess"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.flatten().formErrors[0] ?? "Please check owner controls.",
    };
  }

  const existingOwner = await db.ownerProfile.findUnique({
    where: {
      id: parsed.data.ownerId,
    },
    select: {
      id: true,
      verificationStatus: true,
      plan: true,
      propertyLimit: true,
      whatsappLeadAccess: true,
      leadExportAccess: true,
      userId: true,
    },
  });

  if (!existingOwner) {
    return {
      ok: false,
      message: "Owner not found.",
    };
  }

  await db.$transaction(async (tx) => {
    await tx.ownerProfile.update({
      where: {
        id: existingOwner.id,
      },
      data: {
        verificationStatus: parsed.data.verificationStatus,
        plan: parsed.data.plan,
        propertyLimit: parsed.data.propertyLimit,
        whatsappLeadAccess: parsed.data.whatsappLeadAccess,
        leadExportAccess: parsed.data.leadExportAccess,
        verifiedAt: parsed.data.verificationStatus === "VERIFIED" ? new Date() : null,
      },
    });

    await tx.user.update({
      where: {
        id: existingOwner.userId,
      },
      data: {
        status: parsed.data.verificationStatus === "SUSPENDED" ? "SUSPENDED" : "ACTIVE",
      },
    });

    await tx.auditLog.create({
      data: {
        actorType: "ADMIN",
        actorId: admin.id,
        adminUserId: admin.id,
        action: "OWNER_CONTROLS_UPDATED",
        entityType: "OwnerProfile",
        entityId: existingOwner.id,
        metadata: {
          previous: existingOwner,
          next: parsed.data,
        },
      },
    });
  });

  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/owners");
  revalidatePath(`/admin/owners/${existingOwner.id}`);
  revalidatePath("/owner/profile");

  return {
    ok: true,
    message: "Owner controls updated.",
  };
}
