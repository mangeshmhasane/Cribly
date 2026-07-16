"use server";

import { revalidatePath } from "next/cache";
import { getCurrentAdminUser } from "@/server/auth/current-admin";
import { hashPassword } from "@/server/auth/password";
import { db } from "@/server/db";
import {
  adminOwnerControlsSchema,
  adminOwnerDocumentReviewSchema,
  createAdminOwnerSchema,
} from "./validation";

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

export async function createAdminOwner(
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

  const parsed = createAdminOwnerSchema.safeParse({
    name: getText(formData, "name"),
    businessName: getText(formData, "businessName"),
    email: getText(formData, "email"),
    phone: getText(formData, "phone"),
    password: getText(formData, "password"),
    confirmPassword: getText(formData, "confirmPassword"),
    verificationStatus: getText(formData, "verificationStatus"),
    plan: getText(formData, "plan"),
    propertyLimit: getText(formData, "propertyLimit"),
    whatsappLeadAccess: getText(formData, "whatsappLeadAccess"),
    leadExportAccess: getText(formData, "leadExportAccess"),
  });

  if (!parsed.success) {
    const flattened = parsed.error.flatten();
    const fieldMessage = Object.values(flattened.fieldErrors).flat()[0];

    return {
      ok: false,
      message: fieldMessage ?? flattened.formErrors[0] ?? "Please check owner details.",
    };
  }

  const existingUser = await db.user.findFirst({
    where: {
      OR: [
        {
          email: parsed.data.email,
        },
        {
          phone: parsed.data.phone,
        },
      ],
    },
    select: {
      email: true,
      phone: true,
    },
  });

  if (existingUser) {
    return {
      ok: false,
      message:
        existingUser.email === parsed.data.email
          ? "An account already exists with this email."
          : "An account already exists with this mobile number.",
    };
  }

  const createdOwner = await db.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone,
        passwordHash: hashPassword(parsed.data.password),
        role: "OWNER",
        status: parsed.data.verificationStatus === "SUSPENDED" ? "SUSPENDED" : "ACTIVE",
        ownerProfile: {
          create: {
            displayName: parsed.data.name,
            businessName: parsed.data.businessName,
            contactName: parsed.data.name,
            contactPhone: parsed.data.phone,
            contactEmail: parsed.data.email,
            verificationStatus: parsed.data.verificationStatus,
            plan: parsed.data.plan,
            propertyLimit: parsed.data.propertyLimit,
            whatsappLeadAccess: parsed.data.whatsappLeadAccess,
            leadExportAccess: parsed.data.leadExportAccess,
            planStartedAt: new Date(),
            verifiedAt: parsed.data.verificationStatus === "VERIFIED" ? new Date() : null,
          },
        },
      },
      include: {
        ownerProfile: true,
      },
    });

    if (!user.ownerProfile) {
      throw new Error("Owner profile was not created.");
    }

    await tx.auditLog.create({
      data: {
        actorType: "ADMIN",
        actorId: admin.id,
        adminUserId: admin.id,
        action: "OWNER_CREATED_BY_ADMIN",
        entityType: "OwnerProfile",
        entityId: user.ownerProfile.id,
        metadata: {
          email: parsed.data.email,
          phone: parsed.data.phone,
          verificationStatus: parsed.data.verificationStatus,
          plan: parsed.data.plan,
          propertyLimit: parsed.data.propertyLimit,
        },
      },
    });

    return user.ownerProfile;
  });

  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/owners");

  return {
    ok: true,
    message: `${createdOwner.businessName ?? createdOwner.displayName ?? "Owner"} created.`,
  };
}

export async function reviewAdminOwnerDocument(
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

  const parsed = adminOwnerDocumentReviewSchema.safeParse({
    documentId: getText(formData, "documentId"),
    status: getText(formData, "status"),
    rejectionReason: getText(formData, "rejectionReason"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.flatten().formErrors[0] ?? "Please check document review.",
    };
  }

  const document = await db.ownerDocument.findUnique({
    where: {
      id: parsed.data.documentId,
    },
    select: {
      id: true,
      ownerId: true,
      status: true,
      documentType: true,
    },
  });

  if (!document) {
    return {
      ok: false,
      message: "Document not found.",
    };
  }

  if (parsed.data.status === "REJECTED" && !parsed.data.rejectionReason) {
    return {
      ok: false,
      message: "Add a rejection reason before rejecting a document.",
    };
  }

  await db.$transaction(async (tx) => {
    await tx.ownerDocument.update({
      where: {
        id: document.id,
      },
      data: {
        status: parsed.data.status,
        rejectionReason:
          parsed.data.status === "REJECTED" ? parsed.data.rejectionReason : null,
      },
    });

    await tx.auditLog.create({
      data: {
        actorType: "ADMIN",
        actorId: admin.id,
        adminUserId: admin.id,
        action: "OWNER_DOCUMENT_REVIEWED",
        entityType: "OwnerDocument",
        entityId: document.id,
        metadata: {
          ownerId: document.ownerId,
          documentType: document.documentType,
          previousStatus: document.status,
          nextStatus: parsed.data.status,
        },
      },
    });
  });

  revalidatePath("/admin/owners");
  revalidatePath(`/admin/owners/${document.ownerId}`);
  revalidatePath("/owner/profile");

  return {
    ok: true,
    message: "Document review saved.",
  };
}
