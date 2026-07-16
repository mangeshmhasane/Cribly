"use server";

import { revalidatePath } from "next/cache";
import { getCurrentAdminUser } from "@/server/auth/current-admin";
import { db } from "@/server/db";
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
      status: true,
      isVerified: true,
      isFeatured: true,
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
            note ??
            (action === "request_changes"
              ? "Changes requested by admin."
              : "Rejected by admin."),
        },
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
          note: note ?? null,
          previousStatus: property.status,
          previousIsVerified: property.isVerified,
          previousIsFeatured: property.isFeatured,
        },
      },
    });
  });

  revalidatePath("/admin/properties");
  revalidatePath(`/admin/properties/${property.id}`);
  revalidatePath("/pgs");
  revalidatePath(`/pgs/${property.slug}`);

  return {
    ok: true,
    message: "Property updated.",
  };
}
