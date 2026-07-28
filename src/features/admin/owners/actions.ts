"use server";

import type { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { getCurrentAdminUser } from "@/server/auth/current-admin";
import { hashPassword } from "@/server/auth/password";
import { db } from "@/server/db";
import {
  calculatePackageAmount,
  getPlanExpiryDate,
  ownerPackagePlanConfig,
} from "@/features/owner/packages/package-plans";
import { createOwnerNotification } from "@/features/notifications/server";
import { requiredOwnerDocumentTypes } from "@/features/owner/profile/document-labels";
import {
  adminExtendOwnerPlanSchema,
  adminMarkOwnerPaymentPaidSchema,
  adminOwnerControlsSchema,
  adminOwnerDocumentReviewSchema,
  adminRenewOwnerPlanSchema,
  adminUpdateOwnerPaymentStatusSchema,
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

function buildReceiptNumber(prefix = "ADM") {
  return `CRB-${prefix}-${Date.now().toString(36).toUpperCase()}`;
}

function revalidateOwnerCommercialPaths(ownerId: string) {
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/modules/revenue");
  revalidatePath("/admin/modules/reports");
  revalidatePath("/admin/owners");
  revalidatePath("/admin/owners/package-requests");
  revalidatePath("/admin/payments");
  revalidatePath(`/admin/owners/${ownerId}`);
  revalidatePath("/owner/dashboard");
  revalidatePath("/owner/packages");
  revalidatePath("/owner/payments");
  revalidatePath("/owner/profile");
}

async function getNextOwnerVerificationStatus(
  tx: Prisma.TransactionClient,
  ownerId: string,
) {
  const documents = await tx.ownerDocument.findMany({
    where: {
      ownerId,
      documentType: {
        in: [...requiredOwnerDocumentTypes],
      },
    },
    orderBy: {
      updatedAt: "desc",
    },
    select: {
      documentType: true,
      status: true,
    },
  });
  const latestByType = new Map<string, string>();

  for (const document of documents) {
    if (!latestByType.has(document.documentType)) {
      latestByType.set(document.documentType, document.status);
    }
  }

  if (requiredOwnerDocumentTypes.every((type) => latestByType.get(type) === "APPROVED")) {
    return "VERIFIED";
  }

  if ([...latestByType.values()].some((status) => status === "REJECTED")) {
    return "REJECTED";
  }

  if (latestByType.size > 0) {
    return "UNDER_REVIEW";
  }

  return "PENDING";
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
      owner: {
        select: {
          id: true,
          businessName: true,
          displayName: true,
          contactName: true,
          contactPhone: true,
          contactEmail: true,
          verificationStatus: true,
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

    const nextOwnerVerificationStatus =
      document.owner.verificationStatus === "SUSPENDED"
        ? "SUSPENDED"
        : await getNextOwnerVerificationStatus(tx, document.ownerId);

    if (document.owner.verificationStatus !== "SUSPENDED") {
      await tx.ownerProfile.update({
        where: {
          id: document.ownerId,
        },
        data: {
          verificationStatus: nextOwnerVerificationStatus,
          verifiedAt: nextOwnerVerificationStatus === "VERIFIED" ? new Date() : null,
        },
      });
    }

    if (parsed.data.status === "APPROVED" || parsed.data.status === "REJECTED") {
      await createOwnerNotification(tx, document.owner, {
        key: parsed.data.status === "APPROVED" ? "KYC_APPROVED" : "KYC_REJECTED",
        extraVariables: {
          requestStatus: parsed.data.status.toLowerCase(),
        },
        sentById: admin.id,
        adminNote:
          parsed.data.status === "REJECTED"
            ? parsed.data.rejectionReason
            : `${document.documentType} approved by admin.`,
      });
    }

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
          nextOwnerVerificationStatus,
        },
      },
    });
  });

  revalidatePath("/admin/owners");
  revalidatePath(`/admin/owners/${document.ownerId}`);
  revalidatePath("/admin/modules/kyc");
  revalidatePath("/owner/profile");
  revalidatePath("/owner/notifications");

  return {
    ok: true,
    message: "Document review saved.",
  };
}

export async function markOwnerPlanPaymentPaid(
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

  const parsed = adminMarkOwnerPaymentPaidSchema.safeParse({
    paymentId: getText(formData, "paymentId"),
    manualPaymentMethod: getText(formData, "manualPaymentMethod"),
    paymentReference: getText(formData, "paymentReference"),
    adminNote: getText(formData, "adminNote"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.flatten().formErrors[0] ?? "Please check payment details.",
    };
  }

  const payment = await db.ownerPlanPayment.findUnique({
    where: {
      id: parsed.data.paymentId,
    },
    select: {
      id: true,
      ownerId: true,
      packageRequestId: true,
      purchaseType: true,
      quantity: true,
      plan: true,
      billingCycle: true,
      baseAmount: true,
      discountType: true,
      discountValue: true,
      discountAmount: true,
      finalAmount: true,
      status: true,
      owner: {
        select: {
          planExpiresAt: true,
        },
      },
    },
  });

  if (!payment) {
    return {
      ok: false,
      message: "Payment record not found.",
    };
  }

  if (payment.status !== "PENDING") {
    return {
      ok: false,
      message: "Only pending payments can be marked as paid.",
    };
  }

  const paidAt = new Date();
  const planConfig = ownerPackagePlanConfig[payment.plan];
  const expiresAt =
    payment.purchaseType === "PLAN"
      ? getPlanExpiryDate(paidAt, payment.billingCycle)
      : payment.purchaseType === "EXTRA_PROPERTY"
        ? payment.owner.planExpiresAt
        : null;

  await db.$transaction(async (tx) => {
    await tx.ownerPlanPayment.update({
      where: {
        id: payment.id,
      },
      data: {
        status: "PAID",
        manualPaymentMethod: parsed.data.manualPaymentMethod,
        paymentReference: parsed.data.paymentReference,
        adminNote: parsed.data.adminNote ?? "Manual payment marked paid by admin.",
        paidAt,
        expiresAt,
        markedById: admin.id,
      },
    });

    if (payment.purchaseType === "PLAN" && payment.packageRequestId) {
      await tx.ownerPackageRequest.update({
        where: {
          id: payment.packageRequestId,
        },
        data: {
          status: "APPROVED",
          billingCycle: payment.billingCycle,
          baseAmount: payment.baseAmount,
          discountType: payment.discountType,
          discountValue: payment.discountValue,
          discountAmount: payment.discountAmount,
          finalAmount: payment.finalAmount,
          startsAt: paidAt,
          expiresAt,
          adminNote: parsed.data.adminNote ?? "Payment received and package activated.",
          reviewedById: admin.id,
          reviewedAt: paidAt,
        },
      });
    }

    if (payment.purchaseType === "PLAN") {
      await tx.ownerProfile.update({
        where: {
          id: payment.ownerId,
        },
        data: {
          plan: payment.plan,
          propertyLimit: planConfig.propertyLimit,
          whatsappLeadAccess: planConfig.whatsappLeadAccess,
          leadExportAccess: planConfig.leadExportAccess,
          billingCycle: payment.billingCycle,
          planBaseAmount: payment.baseAmount,
          planDiscountAmount: payment.discountAmount,
          planFinalAmount: payment.finalAmount,
          discountType: payment.discountType,
          discountValue: payment.discountValue,
          discountNote: parsed.data.adminNote ?? null,
          planStartedAt: paidAt,
          planExpiresAt: expiresAt,
        },
      });
    }

    if (payment.purchaseType === "EXTRA_PROPERTY") {
      await tx.ownerProfile.update({
        where: {
          id: payment.ownerId,
        },
        data: {
          propertyLimit: {
            increment: Math.max(payment.quantity, 1),
          },
        },
      });
    }

    await tx.auditLog.create({
      data: {
        actorType: "ADMIN",
        actorId: admin.id,
        adminUserId: admin.id,
        action: "OWNER_PLAN_PAYMENT_MARKED_PAID",
        entityType: "OwnerPlanPayment",
        entityId: payment.id,
        metadata: {
          ownerId: payment.ownerId,
          packageRequestId: payment.packageRequestId,
          purchaseType: payment.purchaseType,
          quantity: payment.quantity,
          plan: payment.plan,
          billingCycle: payment.billingCycle,
          finalAmount: payment.finalAmount,
        },
      },
    });
  });

  revalidateOwnerCommercialPaths(payment.ownerId);

  return {
    ok: true,
    message:
      payment.purchaseType === "PLAN"
        ? "Payment marked paid and owner plan activated."
        : payment.purchaseType === "EXTRA_PROPERTY"
          ? "Payment marked paid and extra property slot activated."
          : "Payment marked paid for PG verification inspection.",
  };
}

export async function updateOwnerPlanPaymentStatus(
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

  const parsed = adminUpdateOwnerPaymentStatusSchema.safeParse({
    paymentId: getText(formData, "paymentId"),
    status: getText(formData, "status"),
    adminNote: getText(formData, "adminNote"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.flatten().formErrors[0] ?? "Please check payment status.",
    };
  }

  const payment = await db.ownerPlanPayment.findUnique({
    where: {
      id: parsed.data.paymentId,
    },
    select: {
      id: true,
      ownerId: true,
      packageRequestId: true,
      status: true,
      purchaseType: true,
      plan: true,
      billingCycle: true,
      finalAmount: true,
    },
  });

  if (!payment) {
    return {
      ok: false,
      message: "Payment record not found.",
    };
  }

  if (payment.status !== "PENDING") {
    return {
      ok: false,
      message: "Only pending payments can be closed.",
    };
  }

  await db.$transaction(async (tx) => {
    await tx.ownerPlanPayment.update({
      where: {
        id: payment.id,
      },
      data: {
        status: parsed.data.status,
        adminNote:
          parsed.data.adminNote ??
          `Payment marked ${parsed.data.status.toLowerCase()} by admin.`,
        markedById: admin.id,
      },
    });

    if (payment.packageRequestId && parsed.data.status !== "FAILED") {
      await tx.ownerPackageRequest.update({
        where: {
          id: payment.packageRequestId,
        },
        data: {
          status: "CANCELLED",
          adminNote:
            parsed.data.adminNote ??
            `Payment ${parsed.data.status.toLowerCase()}; plan request closed.`,
          reviewedById: admin.id,
          reviewedAt: new Date(),
        },
      });
    }

    await tx.auditLog.create({
      data: {
        actorType: "ADMIN",
        actorId: admin.id,
        adminUserId: admin.id,
        action: "OWNER_PLAN_PAYMENT_STATUS_UPDATED",
        entityType: "OwnerPlanPayment",
        entityId: payment.id,
        metadata: {
          ownerId: payment.ownerId,
          packageRequestId: payment.packageRequestId,
          previousStatus: payment.status,
          nextStatus: parsed.data.status,
          purchaseType: payment.purchaseType,
          plan: payment.plan,
          billingCycle: payment.billingCycle,
          finalAmount: payment.finalAmount,
        },
      },
    });
  });

  revalidateOwnerCommercialPaths(payment.ownerId);

  return {
    ok: true,
    message: `Payment marked ${parsed.data.status.toLowerCase()}.`,
  };
}

export async function renewOwnerPlanManually(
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

  const parsed = adminRenewOwnerPlanSchema.safeParse({
    ownerId: getText(formData, "ownerId"),
    plan: getText(formData, "plan"),
    billingCycle: getText(formData, "billingCycle"),
    discountType: getText(formData, "discountType"),
    discountValue: getText(formData, "discountValue"),
    adminNote: getText(formData, "adminNote"),
  });

  if (!parsed.success) {
    const flattened = parsed.error.flatten();
    const fieldMessage = Object.values(flattened.fieldErrors).flat()[0];

    return {
      ok: false,
      message: fieldMessage ?? flattened.formErrors[0] ?? "Please check renewal details.",
    };
  }

  const owner = await db.ownerProfile.findUnique({
    where: {
      id: parsed.data.ownerId,
    },
    select: {
      id: true,
      plan: true,
      propertyLimit: true,
      planExpiresAt: true,
    },
  });

  if (!owner) {
    return {
      ok: false,
      message: "Owner not found.",
    };
  }

  const planConfig = ownerPackagePlanConfig[parsed.data.plan];
  const amount = calculatePackageAmount({
    plan: parsed.data.plan,
    billingCycle: parsed.data.billingCycle,
    discountType: parsed.data.discountType,
    discountValue: parsed.data.discountValue,
  });
  const paidAt = new Date();
  const expiresAt = getPlanExpiryDate(paidAt, parsed.data.billingCycle);

  await db.$transaction(async (tx) => {
    const payment = await tx.ownerPlanPayment.create({
      data: {
        ownerId: owner.id,
        purchaseType: "PLAN",
        plan: parsed.data.plan,
        billingCycle: parsed.data.billingCycle,
        baseAmount: amount.baseAmount,
        discountType: parsed.data.discountType,
        discountValue: parsed.data.discountValue,
        discountAmount: amount.discountAmount,
        finalAmount: amount.finalAmount,
        status: "PAID",
        provider: "MANUAL",
        receiptNumber: buildReceiptNumber("REN"),
        adminNote: parsed.data.adminNote ?? "Manual renewal recorded by admin.",
        paidAt,
        expiresAt,
        markedById: admin.id,
      },
      select: {
        id: true,
      },
    });

    await tx.ownerProfile.update({
      where: {
        id: owner.id,
      },
      data: {
        plan: parsed.data.plan,
        propertyLimit: planConfig.propertyLimit,
        whatsappLeadAccess: planConfig.whatsappLeadAccess,
        leadExportAccess: planConfig.leadExportAccess,
        billingCycle: parsed.data.billingCycle,
        planBaseAmount: amount.baseAmount,
        planDiscountAmount: amount.discountAmount,
        planFinalAmount: amount.finalAmount,
        discountType: parsed.data.discountType,
        discountValue: parsed.data.discountValue,
        discountNote: parsed.data.adminNote ?? null,
        planStartedAt: paidAt,
        planExpiresAt: expiresAt,
      },
    });

    await tx.auditLog.create({
      data: {
        actorType: "ADMIN",
        actorId: admin.id,
        adminUserId: admin.id,
        action: "OWNER_PLAN_RENEWED_MANUALLY",
        entityType: "OwnerPlanPayment",
        entityId: payment.id,
        metadata: {
          ownerId: owner.id,
          previousPlan: owner.plan,
          previousPlanExpiresAt: owner.planExpiresAt,
          nextPlan: parsed.data.plan,
          billingCycle: parsed.data.billingCycle,
          finalAmount: amount.finalAmount,
        },
      },
    });
  });

  revalidateOwnerCommercialPaths(owner.id);

  return {
    ok: true,
    message: "Manual renewal saved and owner plan activated.",
  };
}

export async function extendOwnerPlanValidity(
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

  const parsed = adminExtendOwnerPlanSchema.safeParse({
    ownerId: getText(formData, "ownerId"),
    days: getText(formData, "days"),
    adminNote: getText(formData, "adminNote"),
  });

  if (!parsed.success) {
    const flattened = parsed.error.flatten();
    const fieldMessage = Object.values(flattened.fieldErrors).flat()[0];

    return {
      ok: false,
      message: fieldMessage ?? flattened.formErrors[0] ?? "Please check extension details.",
    };
  }

  const owner = await db.ownerProfile.findUnique({
    where: {
      id: parsed.data.ownerId,
    },
    select: {
      id: true,
      plan: true,
      planExpiresAt: true,
    },
  });

  if (!owner) {
    return {
      ok: false,
      message: "Owner not found.",
    };
  }

  if (owner.plan === "FREE") {
    return {
      ok: false,
      message: "Free plan does not have paid validity to extend.",
    };
  }

  const baseDate =
    owner.planExpiresAt && owner.planExpiresAt.getTime() > Date.now()
      ? owner.planExpiresAt
      : new Date();
  const nextExpiry = new Date(baseDate);
  nextExpiry.setDate(nextExpiry.getDate() + parsed.data.days);

  await db.$transaction(async (tx) => {
    await tx.ownerProfile.update({
      where: {
        id: owner.id,
      },
      data: {
        planExpiresAt: nextExpiry,
      },
    });

    const latestPayment = await tx.ownerPlanPayment.findFirst({
      where: {
        ownerId: owner.id,
        status: "PAID",
      },
      orderBy: {
        paidAt: "desc",
      },
      select: {
        id: true,
      },
    });

    if (latestPayment) {
      await tx.ownerPlanPayment.update({
        where: {
          id: latestPayment.id,
        },
        data: {
          expiresAt: nextExpiry,
          adminNote: parsed.data.adminNote ?? "Validity extended by admin.",
        },
      });
    }

    await tx.auditLog.create({
      data: {
        actorType: "ADMIN",
        actorId: admin.id,
        adminUserId: admin.id,
        action: "OWNER_PLAN_VALIDITY_EXTENDED",
        entityType: "OwnerProfile",
        entityId: owner.id,
        metadata: {
          ownerId: owner.id,
          previousPlanExpiresAt: owner.planExpiresAt,
          nextPlanExpiresAt: nextExpiry,
          days: parsed.data.days,
          adminNote: parsed.data.adminNote,
        },
      },
    });
  });

  revalidateOwnerCommercialPaths(owner.id);

  return {
    ok: true,
    message: "Owner plan validity extended.",
  };
}
