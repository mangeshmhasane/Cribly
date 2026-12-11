"use server";

import { revalidatePath } from "next/cache";
import type { SharingType, TenantDocumentType, UserGender } from "@prisma/client";
import { createOwnerNotification } from "@/features/notifications/server";
import { deleteUpload, saveUpload } from "@/lib/upload-storage";
import { formatDate, formatInr } from "@/lib/format";
import { getCurrentOwnerProfile } from "@/server/auth/current-owner";
import { db } from "@/server/db";
import { getTenantFeatureAccess } from "./access";
import { decimalToNumber, getCurrentRentPeriod } from "./rent-period";
import {
  markRentPaidSchema,
  rentReminderSchema,
  tenantDocumentUploadSchema,
  tenantFormSchema,
  tenantKycStatusSchema,
  tenantStatusSchema,
  tenantUpdateFormSchema,
} from "./validation";

export type OwnerTenantActionState = {
  ok: boolean;
  message: string;
};

const initialError = {
  ok: false,
  message: "Please check tenant details and try again.",
};

const maxTenantDocumentSizeBytes = 5 * 1024 * 1024;
const tenantDocumentMimeExtensions: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function getText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function parseDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function cleanOptional(value: string | undefined) {
  return value && value.length > 0 ? value : null;
}

function buildCurrentRentRecord(args: {
  tenantId: string;
  ownerId: string;
  propertyId: string;
  rentCycleDay: number;
  rentAmount: number;
}) {
  const period = getCurrentRentPeriod(new Date(), args.rentCycleDay);

  return {
    where: {
      tenantId_periodStart: {
        tenantId: args.tenantId,
        periodStart: period.periodStart,
      },
    },
    create: {
      tenantId: args.tenantId,
      ownerId: args.ownerId,
      propertyId: args.propertyId,
      periodStart: period.periodStart,
      periodEnd: period.periodEnd,
      dueDate: period.dueDate,
      rentAmount: args.rentAmount,
      status: "DUE" as const,
    },
    update: {
      rentAmount: args.rentAmount,
      dueDate: period.dueDate,
    },
  };
}

export async function createOwnerTenantAction(
  _previousState: OwnerTenantActionState,
  formData: FormData,
): Promise<OwnerTenantActionState> {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return {
      ok: false,
      message: "No owner profile is available for this session.",
    };
  }

  const tenantAccess = getTenantFeatureAccess(owner);

  if (!tenantAccess.enabled) {
    return {
      ok: false,
      message: tenantAccess.reason,
    };
  }

  const parsed = tenantFormSchema.safeParse({
    propertyId: getText(formData, "propertyId"),
    leadId: getText(formData, "leadId"),
    name: getText(formData, "name"),
    phone: getText(formData, "phone"),
    email: getText(formData, "email"),
    gender: getText(formData, "gender"),
    occupation: getText(formData, "occupation"),
    emergencyContactName: getText(formData, "emergencyContactName"),
    emergencyContactPhone: getText(formData, "emergencyContactPhone"),
    roomLabel: getText(formData, "roomLabel"),
    sharingType: getText(formData, "sharingType"),
    rentAmount: getText(formData, "rentAmount"),
    depositAmount: getText(formData, "depositAmount"),
    rentCycleDay: getText(formData, "rentCycleDay") || "1",
    moveInDate: getText(formData, "moveInDate"),
    notes: getText(formData, "notes"),
  });

  if (!parsed.success) {
    return {
      ...initialError,
      message: parsed.error.flatten().formErrors[0] ?? initialError.message,
    };
  }

  const property = await db.property.findFirst({
    where: {
      id: parsed.data.propertyId,
      ownerId: owner.id,
    },
    select: {
      id: true,
    },
  });

  if (!property) {
    return {
      ok: false,
      message: "Selected property is not available for this owner.",
    };
  }

  const existingTenantCount = await db.tenant.count({
    where: {
      ownerId: owner.id,
      status: {
        in: ["ACTIVE", "NOTICE_PERIOD"],
      },
    },
  });

  if (existingTenantCount >= tenantAccess.tenantLimit) {
    return {
      ok: false,
      message: `Your ${tenantAccess.planLabel} plan supports up to ${tenantAccess.tenantLimit} active tenants. Upgrade to add more.`,
    };
  }

  const moveInDate = parseDate(parsed.data.moveInDate);

  if (!moveInDate) {
    return {
      ok: false,
      message: "Select a valid move-in date.",
    };
  }

  const tenant = await db.$transaction(async (tx) => {
    const createdTenant = await tx.tenant.create({
      data: {
        ownerId: owner.id,
        propertyId: property.id,
        leadId: cleanOptional(parsed.data.leadId),
        name: parsed.data.name,
        phone: parsed.data.phone,
        email: cleanOptional(parsed.data.email),
        gender: parsed.data.gender ? (parsed.data.gender as UserGender) : null,
        occupation: cleanOptional(parsed.data.occupation),
        emergencyContactName: cleanOptional(parsed.data.emergencyContactName),
        emergencyContactPhone: cleanOptional(parsed.data.emergencyContactPhone),
        roomLabel: cleanOptional(parsed.data.roomLabel),
        sharingType: parsed.data.sharingType ? (parsed.data.sharingType as SharingType) : null,
        rentAmount: parsed.data.rentAmount,
        depositAmount:
          parsed.data.depositAmount === "" || parsed.data.depositAmount === undefined
            ? null
            : Number(parsed.data.depositAmount),
        rentCycleDay: parsed.data.rentCycleDay,
        moveInDate,
        notes: cleanOptional(parsed.data.notes),
      },
      select: {
        id: true,
        propertyId: true,
      },
    });

    await tx.tenantRentPayment.upsert(
      buildCurrentRentRecord({
        tenantId: createdTenant.id,
        ownerId: owner.id,
        propertyId: createdTenant.propertyId,
        rentCycleDay: parsed.data.rentCycleDay,
        rentAmount: parsed.data.rentAmount,
      }),
    );

    if (parsed.data.leadId) {
      await tx.lead.updateMany({
        where: {
          id: parsed.data.leadId,
          ownerId: owner.id,
        },
        data: {
          status: "BOOKED",
        },
      });

      await tx.leadNote.create({
        data: {
          leadId: parsed.data.leadId,
          ownerId: owner.id,
          authorType: "OWNER",
          note: "Converted to tenant from owner lead details.",
        },
      });
    }

    return createdTenant;
  });

  revalidatePath("/owner/tenants");
  revalidatePath("/owner/leads");
  revalidatePath(`/owner/tenants#tenant-${tenant.id}`);

  return {
    ok: true,
    message: "Tenant added successfully.",
  };
}

export async function convertLeadToTenantAction(
  previousState: OwnerTenantActionState,
  formData: FormData,
) {
  return createOwnerTenantAction(previousState, formData);
}

export async function updateOwnerTenantAction(
  _previousState: OwnerTenantActionState,
  formData: FormData,
): Promise<OwnerTenantActionState> {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return {
      ok: false,
      message: "No owner profile is available for this session.",
    };
  }

  const tenantAccess = getTenantFeatureAccess(owner);

  if (!tenantAccess.enabled) {
    return {
      ok: false,
      message: tenantAccess.reason,
    };
  }

  const parsed = tenantUpdateFormSchema.safeParse({
    tenantId: getText(formData, "tenantId"),
    propertyId: getText(formData, "propertyId"),
    leadId: getText(formData, "leadId"),
    name: getText(formData, "name"),
    phone: getText(formData, "phone"),
    email: getText(formData, "email"),
    gender: getText(formData, "gender"),
    occupation: getText(formData, "occupation"),
    emergencyContactName: getText(formData, "emergencyContactName"),
    emergencyContactPhone: getText(formData, "emergencyContactPhone"),
    roomLabel: getText(formData, "roomLabel"),
    sharingType: getText(formData, "sharingType"),
    rentAmount: getText(formData, "rentAmount"),
    depositAmount: getText(formData, "depositAmount"),
    rentCycleDay: getText(formData, "rentCycleDay") || "1",
    moveInDate: getText(formData, "moveInDate"),
    notes: getText(formData, "notes"),
  });

  if (!parsed.success) {
    return {
      ...initialError,
      message: parsed.error.flatten().formErrors[0] ?? initialError.message,
    };
  }

  const tenant = await db.tenant.findFirst({
    where: {
      id: parsed.data.tenantId,
      ownerId: owner.id,
    },
    select: {
      id: true,
    },
  });

  if (!tenant) {
    return {
      ok: false,
      message: "Tenant is not available for this owner.",
    };
  }

  const property = await db.property.findFirst({
    where: {
      id: parsed.data.propertyId,
      ownerId: owner.id,
    },
    select: {
      id: true,
    },
  });

  if (!property) {
    return {
      ok: false,
      message: "Selected property is not available for this owner.",
    };
  }

  const moveInDate = parseDate(parsed.data.moveInDate);

  if (!moveInDate) {
    return {
      ok: false,
      message: "Select a valid move-in date.",
    };
  }

  await db.$transaction(async (tx) => {
    await tx.tenant.update({
      where: {
        id: tenant.id,
      },
      data: {
        propertyId: property.id,
        name: parsed.data.name,
        phone: parsed.data.phone,
        email: cleanOptional(parsed.data.email),
        gender: parsed.data.gender ? (parsed.data.gender as UserGender) : null,
        occupation: cleanOptional(parsed.data.occupation),
        emergencyContactName: cleanOptional(parsed.data.emergencyContactName),
        emergencyContactPhone: cleanOptional(parsed.data.emergencyContactPhone),
        roomLabel: cleanOptional(parsed.data.roomLabel),
        sharingType: parsed.data.sharingType ? (parsed.data.sharingType as SharingType) : null,
        rentAmount: parsed.data.rentAmount,
        depositAmount:
          parsed.data.depositAmount === "" || parsed.data.depositAmount === undefined
            ? null
            : Number(parsed.data.depositAmount),
        rentCycleDay: parsed.data.rentCycleDay,
        moveInDate,
        notes: cleanOptional(parsed.data.notes),
      },
    });

    await tx.tenantRentPayment.upsert(
      buildCurrentRentRecord({
        tenantId: tenant.id,
        ownerId: owner.id,
        propertyId: property.id,
        rentCycleDay: parsed.data.rentCycleDay,
        rentAmount: parsed.data.rentAmount,
      }),
    );
  });

  revalidatePath("/owner/tenants");

  return {
    ok: true,
    message: "Tenant details updated.",
  };
}

export async function updateTenantStatusAction(formData: FormData) {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return;
  }

  const tenantAccess = getTenantFeatureAccess(owner);

  if (!tenantAccess.enabled) {
    return;
  }

  const parsed = tenantStatusSchema.safeParse({
    tenantId: getText(formData, "tenantId"),
    status: getText(formData, "status"),
    noticeDate: getText(formData, "noticeDate"),
    moveOutDate: getText(formData, "moveOutDate"),
  });

  if (!parsed.success) {
    return;
  }

  await db.tenant.updateMany({
    where: {
      id: parsed.data.tenantId,
      ownerId: owner.id,
    },
    data: {
      status: parsed.data.status,
      noticeDate: parsed.data.noticeDate ? parseDate(parsed.data.noticeDate) : null,
      moveOutDate: parsed.data.moveOutDate ? parseDate(parsed.data.moveOutDate) : null,
    },
  });

  revalidatePath("/owner/tenants");
}

export async function updateTenantKycStatusAction(formData: FormData) {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return;
  }

  const tenantAccess = getTenantFeatureAccess(owner);

  if (!tenantAccess.enabled) {
    return;
  }

  const parsed = tenantKycStatusSchema.safeParse({
    tenantId: getText(formData, "tenantId"),
    kycStatus: getText(formData, "kycStatus"),
  });

  if (!parsed.success) {
    return;
  }

  await db.tenant.updateMany({
    where: {
      id: parsed.data.tenantId,
      ownerId: owner.id,
    },
    data: {
      kycStatus: parsed.data.kycStatus,
    },
  });

  revalidatePath("/owner/tenants");
}

export async function markTenantRentPaidAction(
  _previousState: OwnerTenantActionState,
  formData: FormData,
): Promise<OwnerTenantActionState> {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return {
      ok: false,
      message: "No owner profile is available for this session.",
    };
  }

  const tenantAccess = getTenantFeatureAccess(owner);

  if (!tenantAccess.enabled) {
    return {
      ok: false,
      message: tenantAccess.reason,
    };
  }

  const parsed = markRentPaidSchema.safeParse({
    tenantId: getText(formData, "tenantId"),
    paidAmount: getText(formData, "paidAmount"),
    paymentMode: getText(formData, "paymentMode"),
    paymentReference: getText(formData, "paymentReference"),
    notes: getText(formData, "notes"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.flatten().formErrors[0] ?? "Please check rent payment details.",
    };
  }

  const tenant = await db.tenant.findFirst({
    where: {
      id: parsed.data.tenantId,
      ownerId: owner.id,
    },
    select: {
      id: true,
      ownerId: true,
      propertyId: true,
      rentCycleDay: true,
      rentAmount: true,
    },
  });

  if (!tenant) {
    return {
      ok: false,
      message: "Tenant is not available for this owner.",
    };
  }

  const period = getCurrentRentPeriod(new Date(), tenant.rentCycleDay);

  await db.tenantRentPayment.upsert({
    where: {
      tenantId_periodStart: {
        tenantId: tenant.id,
        periodStart: period.periodStart,
      },
    },
    create: {
      tenantId: tenant.id,
      ownerId: tenant.ownerId,
      propertyId: tenant.propertyId,
      periodStart: period.periodStart,
      periodEnd: period.periodEnd,
      dueDate: period.dueDate,
      rentAmount: tenant.rentAmount,
      paidAmount: parsed.data.paidAmount,
      paidAt: new Date(),
      paymentMode: cleanOptional(parsed.data.paymentMode),
      paymentReference: cleanOptional(parsed.data.paymentReference),
      notes: cleanOptional(parsed.data.notes),
      status: "PAID",
    },
    update: {
      paidAmount: parsed.data.paidAmount,
      paidAt: new Date(),
      paymentMode: cleanOptional(parsed.data.paymentMode),
      paymentReference: cleanOptional(parsed.data.paymentReference),
      notes: cleanOptional(parsed.data.notes),
      status: "PAID",
    },
  });

  revalidatePath("/owner/tenants");

  return {
    ok: true,
    message: "Rent marked as paid.",
  };
}

export async function sendTenantRentReminderAction(formData: FormData) {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return;
  }

  const tenantAccess = getTenantFeatureAccess(owner);

  if (!tenantAccess.rentNotificationsEnabled) {
    return;
  }

  const parsed = rentReminderSchema.safeParse({
    paymentId: getText(formData, "paymentId"),
  });

  if (!parsed.success) {
    return;
  }

  const payment = await db.tenantRentPayment.findFirst({
    where: {
      id: parsed.data.paymentId,
      ownerId: owner.id,
      status: {
        in: ["DUE", "PARTIAL", "OVERDUE"],
      },
    },
    select: {
      id: true,
      dueDate: true,
      periodStart: true,
      rentAmount: true,
      paidAmount: true,
      status: true,
      tenant: {
        select: {
          id: true,
          name: true,
          phone: true,
          roomLabel: true,
        },
      },
      property: {
        select: {
          title: true,
          locality: true,
        },
      },
    },
  });

  if (!payment) {
    return;
  }

  const rentAmount = decimalToNumber(payment.rentAmount) ?? 0;
  const paidAmount = decimalToNumber(payment.paidAmount) ?? 0;
  const balanceAmount = Math.max(0, rentAmount - paidAmount);
  const reminderMarker = `tenant-rent-reminder:${payment.id}:${new Date().toISOString()}`;
  const message = `Hi ${payment.tenant.name}, this is a CRIBLY rent reminder for ${formatInr(
    balanceAmount,
  )} at ${payment.property.title}. Due date: ${formatDate(payment.dueDate)}.`;

  await db.$transaction(async (tx) => {
    await tx.auditLog.create({
      data: {
        actorType: "OWNER",
        actorId: owner.id,
        action: "TENANT_RENT_REMINDER_SENT",
        entityType: "TenantRentPayment",
        entityId: payment.id,
        metadata: {
          tenantId: payment.tenant.id,
          tenantName: payment.tenant.name,
          tenantPhone: payment.tenant.phone,
          propertyName: payment.property.title,
          locality: payment.property.locality,
          roomLabel: payment.tenant.roomLabel,
          periodStart: payment.periodStart.toISOString(),
          dueDate: payment.dueDate.toISOString(),
          status: payment.status,
          balanceAmount,
          message,
        },
      },
    });

    await createOwnerNotification(tx, { ...owner, planPayments: [] }, {
      key: "TENANT_RENT_DUE",
      extraVariables: {
        tenantName: payment.tenant.name,
        propertyName: payment.property.title,
        rentAmount: formatInr(balanceAmount),
        rentDueDate: formatDate(payment.dueDate),
        rentStatus: payment.status.toLowerCase().replaceAll("_", " "),
      },
      adminNote: reminderMarker,
      provider: "OWNER_RENT_REMINDER",
    });
  });

  revalidatePath("/owner/tenants");
  revalidatePath("/owner/dashboard");
}

export async function uploadTenantDocumentAction(
  _previousState: OwnerTenantActionState,
  formData: FormData,
): Promise<OwnerTenantActionState> {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return {
      ok: false,
      message: "No owner profile is available for this session.",
    };
  }

  const tenantAccess = getTenantFeatureAccess(owner);

  if (!tenantAccess.documentsEnabled) {
    return {
      ok: false,
      message: "Tenant document upload is available from Growth plan.",
    };
  }

  const parsed = tenantDocumentUploadSchema.safeParse({
    tenantId: getText(formData, "tenantId"),
    documentType: getText(formData, "documentType"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Select a valid tenant and document type.",
    };
  }

  const fileValue = formData.get("documentFile");

  if (!(fileValue instanceof File) || fileValue.size === 0) {
    return {
      ok: false,
      message: "Upload a document file.",
    };
  }

  const extension = tenantDocumentMimeExtensions[fileValue.type];

  if (!extension) {
    return {
      ok: false,
      message: "Upload PDF, JPG, PNG, or WebP documents only.",
    };
  }

  if (fileValue.size > maxTenantDocumentSizeBytes) {
    return {
      ok: false,
      message: "Document must be 5 MB or smaller.",
    };
  }

  const tenant = await db.tenant.findFirst({
    where: {
      id: parsed.data.tenantId,
      ownerId: owner.id,
    },
    select: {
      id: true,
    },
  });

  if (!tenant) {
    return {
      ok: false,
      message: "Tenant is not available for this owner.",
    };
  }

  const savedFile = await saveUpload({
    area: "tenant-documents",
    ownerId: owner.id,
    entityId: tenant.id,
    file: fileValue,
    extension,
    access: "private",
  });

  let replacedFileUrl: string | null = null;

  await db.$transaction(async (tx) => {
    const existingDocument = await tx.tenantDocument.findFirst({
      where: {
        tenantId: tenant.id,
        ownerId: owner.id,
      },
      orderBy: {
        updatedAt: "desc",
      },
      select: {
        id: true,
        fileUrl: true,
      },
    });

    if (existingDocument) {
      await tx.tenantDocument.update({
        where: {
          id: existingDocument.id,
        },
        data: {
          documentType: parsed.data.documentType as TenantDocumentType,
          status: "PENDING",
          rejectionReason: null,
          ...savedFile,
        },
      });
      replacedFileUrl = existingDocument.fileUrl;
    } else {
      await tx.tenantDocument.create({
        data: {
          tenantId: tenant.id,
          ownerId: owner.id,
          documentType: parsed.data.documentType as TenantDocumentType,
          ...savedFile,
        },
      });
    }

    await tx.tenant.update({
      where: {
        id: tenant.id,
      },
      data: {
        kycStatus: "PENDING",
      },
    });
  });

  if (replacedFileUrl) {
    await deleteUpload(replacedFileUrl);
  }

  revalidatePath("/owner/tenants");

  return {
    ok: true,
    message: "Tenant document saved.",
  };
}

export async function deleteTenantDocumentAction(formData: FormData) {
  const owner = await getCurrentOwnerProfile();
  const documentId = getText(formData, "documentId");

  if (!owner || !documentId) {
    return;
  }

  const tenantAccess = getTenantFeatureAccess(owner);

  if (!tenantAccess.documentsEnabled) {
    return;
  }

  const document = await db.tenantDocument.findFirst({
    where: {
      id: documentId,
      ownerId: owner.id,
      status: {
        not: "APPROVED",
      },
    },
    select: {
      id: true,
      fileUrl: true,
    },
  });

  if (!document) {
    return;
  }

  await db.tenantDocument.delete({
    where: {
      id: document.id,
    },
  });

  await deleteUpload(document.fileUrl);

  revalidatePath("/owner/tenants");
}
