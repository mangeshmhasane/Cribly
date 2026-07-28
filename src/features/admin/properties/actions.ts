"use server";

import { revalidatePath } from "next/cache";
import { getCurrentAdminUser } from "@/server/auth/current-admin";
import { db } from "@/server/db";
import { createOwnerNotification } from "@/features/notifications/server";
import { adminPropertyModerationSchema } from "./validation";

export type AdminPropertyActionState = {
  ok: boolean;
  message: string;
};

function getText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function moderateAdminProperty(
  _previousState: AdminPropertyActionState,
  formData: FormData,
): Promise<AdminPropertyActionState> {
  const admin = await getCurrentAdminUser();

  if (!admin) {
    return {
      ok: false,
      message: "No active admin user is available for this session.",
    };
  }

  const parsed = adminPropertyModerationSchema.safeParse({
    propertyId: getText(formData, "propertyId"),
    action: getText(formData, "action"),
    note: getText(formData, "note"),
    suggestedCorrectionNote: getText(formData, "suggestedCorrectionNote"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message:
        parsed.error.flatten().formErrors[0] ??
        "Please check the moderation action.",
    };
  }

  const property = await db.property.findUnique({
    where: {
      id: parsed.data.propertyId,
    },
    select: {
      id: true,
      slug: true,
      title: true,
      status: true,
      isVerified: true,
      isFeatured: true,
      owner: {
        select: {
          id: true,
          businessName: true,
          displayName: true,
          contactName: true,
          contactPhone: true,
          contactEmail: true,
          plan: true,
          planExpiresAt: true,
          notificationPreference: true,
          planPayments: {
            where: {
              status: "PENDING",
            },
            select: {
              finalAmount: true,
            },
          },
        },
      },
    },
  });

  if (!property) {
    return {
      ok: false,
      message: "Property not found.",
    };
  }

  const action = parsed.data.action;
  const note = parsed.data.note;
  const correctionNote = note ?? parsed.data.suggestedCorrectionNote;

  await db.$transaction(async (tx) => {
    if (action === "approve") {
      await tx.property.update({
        where: {
          id: property.id,
        },
        data: {
          status: "APPROVED",
          approvedAt: new Date(),
          rejectedReason: null,
        },
      });

      await createOwnerNotification(tx, property.owner, {
        key: "PROPERTY_APPROVED",
        extraVariables: {
          propertyName: property.title,
        },
        sentById: admin.id,
        adminNote: note ?? "Property approved by admin.",
      });
    }

    if (action === "make_inactive") {
      await tx.property.update({
        where: {
          id: property.id,
        },
        data: {
          status: "INACTIVE",
        },
      });
    }

    if (action === "reactivate") {
      await tx.property.update({
        where: {
          id: property.id,
        },
        data: {
          status: "APPROVED",
          approvedAt: new Date(),
          rejectedReason: null,
        },
      });
    }

    if (action === "archive") {
      await tx.property.update({
        where: {
          id: property.id,
        },
        data: {
          status: "ARCHIVED",
          isFeatured: false,
        },
      });
    }

    if (action === "reject" || action === "request_changes") {
      await tx.property.update({
        where: {
          id: property.id,
        },
        data: {
          status: "REJECTED",
          approvedAt: null,
          rejectedReason:
            correctionNote ??
            (action === "request_changes"
              ? "Changes requested by admin."
              : "Rejected by admin."),
        },
      });

      await createOwnerNotification(tx, property.owner, {
        key: "PROPERTY_REJECTED",
        extraVariables: {
          propertyName: property.title,
          requestStatus: action === "request_changes" ? "changes requested" : "rejected",
        },
        sentById: admin.id,
        adminNote: correctionNote ?? "Property needs admin-requested changes.",
      });
    }

    if (action === "toggle_verified") {
      await tx.property.update({
        where: {
          id: property.id,
        },
        data: {
          isVerified: !property.isVerified,
        },
      });
    }

    if (action === "toggle_featured") {
      await tx.property.update({
        where: {
          id: property.id,
        },
        data: {
          isFeatured: !property.isFeatured,
        },
      });
    }

    await tx.auditLog.create({
      data: {
        actorType: "ADMIN",
        actorId: admin.id,
        adminUserId: admin.id,
        action:
          action === "request_changes"
            ? "PROPERTY_CHANGES_REQUESTED"
            : `PROPERTY_${action.toUpperCase()}`,
        entityType: "Property",
        entityId: property.id,
        metadata: {
          note: correctionNote ?? null,
          adminTypedNote: note ?? null,
          suggestedCorrectionNote: parsed.data.suggestedCorrectionNote ?? null,
          previousStatus: property.status,
          previousIsVerified: property.isVerified,
          previousIsFeatured: property.isFeatured,
        },
      },
    });
  });

  revalidatePath("/admin/properties");
  revalidatePath(`/admin/properties/${property.id}`);
  revalidatePath("/owner/properties");
  revalidatePath(`/owner/properties/${property.id}`);
  revalidatePath("/pgs");
  revalidatePath(`/pgs/${property.slug}`);
  revalidatePath("/owner/notifications");

  return {
    ok: true,
    message: "Property updated.",
  };
}
