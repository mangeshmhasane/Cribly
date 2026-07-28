"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  markOwnerPlanPaymentPaid,
  updateOwnerPlanPaymentStatus,
} from "@/features/admin/owners/actions";
import {
  billingCycles,
  calculateDiscountAmount,
  calculatePackageAmount,
  discountTypes,
  getOwnerAddOnAmount,
  getOwnerAddOnLabel,
  ownerPackagePlans,
} from "@/features/owner/packages/package-plans";
import { createOwnerNotification } from "@/features/notifications/server";
import { OWNER_PAYMENT_SETTINGS_KEY } from "@/features/payments/platform-payment-settings";
import { getCurrentAdminUser } from "@/server/auth/current-admin";
import { db } from "@/server/db";

const emptyState = {
  ok: false,
  message: "",
};

export type AdminPaymentSettingsActionState = {
  ok: boolean;
  message: string;
};

export type AdminCreateOwnerInvoiceActionState = {
  ok: boolean;
  message: string;
};

const paymentSettingsSchema = z.object({
  upiId: z.string().trim().max(120, "UPI ID should be 120 characters or less.").optional(),
  accountName: z.string().trim().max(120, "Account name should be 120 characters or less.").optional(),
  bankName: z.string().trim().max(120, "Bank name should be 120 characters or less.").optional(),
  accountNumber: z.string().trim().max(60, "Account number should be 60 characters or less.").optional(),
  ifscCode: z
    .string()
    .trim()
    .toUpperCase()
    .max(20, "IFSC should be 20 characters or less.")
    .optional(),
  branchName: z.string().trim().max(120, "Branch should be 120 characters or less.").optional(),
  paymentQrUrl: z
    .string()
    .trim()
    .max(500, "QR URL should be 500 characters or less.")
    .optional(),
  supportPhone: z.string().trim().max(30, "Support phone should be 30 characters or less.").optional(),
  supportEmail: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid support email.")
    .optional()
    .or(z.literal("")),
  instructions: z.string().trim().max(600, "Instructions should be 600 characters or less.").optional(),
  cashInstructions: z
    .string()
    .trim()
    .max(400, "Cash instructions should be 400 characters or less.")
    .optional(),
});

const createOwnerInvoiceSchema = z.object({
  ownerId: z.string().min(1, "Select an owner."),
  purchaseType: z.enum(["PLAN", "PG_VERIFICATION", "EXTRA_PROPERTY"]),
  plan: z.enum(ownerPackagePlans),
  billingCycle: z.enum(billingCycles),
  quantity: z.coerce.number().int().min(1).max(25),
  discountType: z.enum(discountTypes),
  discountValue: z.coerce.number().int().min(0).max(1000000),
  adminNote: z
    .string()
    .trim()
    .max(400, "Admin note should be 400 characters or less.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
});

function getText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function nullableText(value: string | undefined) {
  return value && value.length > 0 ? value : null;
}

function buildReceiptNumber(prefix = "INV") {
  return `CRB-${prefix}-${Date.now().toString(36).toUpperCase()}`;
}

export async function markOwnerPlanPaymentPaidFromOperations(formData: FormData) {
  await markOwnerPlanPaymentPaid(emptyState, formData);

  revalidatePath("/admin/payments");
  revalidatePath("/admin/modules/revenue");
}

export async function updateOwnerPlanPaymentStatusFromOperations(formData: FormData) {
  await updateOwnerPlanPaymentStatus(emptyState, formData);

  revalidatePath("/admin/payments");
  revalidatePath("/admin/modules/revenue");
}

export async function createAdminOwnerPaymentInvoice(
  _previousState: AdminCreateOwnerInvoiceActionState,
  formData: FormData,
): Promise<AdminCreateOwnerInvoiceActionState> {
  const admin = await getCurrentAdminUser();

  if (!admin) {
    return {
      ok: false,
      message: "No active admin user is available for this session.",
    };
  }

  const parsed = createOwnerInvoiceSchema.safeParse({
    ownerId: getText(formData, "ownerId"),
    purchaseType: getText(formData, "purchaseType"),
    plan: getText(formData, "plan"),
    billingCycle: getText(formData, "billingCycle"),
    quantity: getText(formData, "quantity") || "1",
    discountType: getText(formData, "discountType") || "NONE",
    discountValue: getText(formData, "discountValue") || "0",
    adminNote: getText(formData, "adminNote"),
  });

  if (!parsed.success) {
    const flattened = parsed.error.flatten();
    const fieldMessage = Object.values(flattened.fieldErrors).flat()[0];

    return {
      ok: false,
      message: fieldMessage ?? flattened.formErrors[0] ?? "Please check invoice details.",
    };
  }

  const owner = await db.ownerProfile.findUnique({
    where: {
      id: parsed.data.ownerId,
    },
    select: {
      id: true,
      businessName: true,
      displayName: true,
      contactName: true,
      contactPhone: true,
      contactEmail: true,
      plan: true,
      billingCycle: true,
      planExpiresAt: true,
      notificationPreference: true,
    },
  });

  if (!owner) {
    return {
      ok: false,
      message: "Owner not found.",
    };
  }

  const purchaseType = parsed.data.purchaseType;
  const plan = purchaseType === "PLAN" ? parsed.data.plan : owner.plan;
  const billingCycle = purchaseType === "PLAN" ? parsed.data.billingCycle : owner.billingCycle;
  const quantity = purchaseType === "PLAN" ? 1 : parsed.data.quantity;
  const addOnCode = purchaseType === "PLAN" ? null : purchaseType;
  const prefix =
    purchaseType === "PLAN" ? "ADM" : purchaseType === "PG_VERIFICATION" ? "VRF" : "EXT";

  const amount =
    purchaseType === "PLAN"
      ? calculatePackageAmount({
          plan,
          billingCycle,
          discountType: parsed.data.discountType,
          discountValue: parsed.data.discountValue,
        })
      : (() => {
          const unitAmount = getOwnerAddOnAmount(owner.plan, purchaseType);

          if (!unitAmount || unitAmount <= 0) {
            return null;
          }

          const baseAmount = unitAmount * quantity;
          const discountAmount = calculateDiscountAmount(
            baseAmount,
            parsed.data.discountType,
            parsed.data.discountValue,
          );

          return {
            baseAmount,
            discountAmount,
            finalAmount: Math.max(baseAmount - discountAmount, 0),
          };
        })();

  if (!amount) {
    return {
      ok: false,
      message:
        purchaseType === "EXTRA_PROPERTY"
          ? "Extra property slot invoice is available only for plans with add-on pricing."
          : "This add-on is not available for the selected owner plan.",
    };
  }

  const invoice = await db.$transaction(async (tx) => {
    const payment = await tx.ownerPlanPayment.create({
      data: {
        ownerId: owner.id,
        purchaseType,
        addOnCode,
        quantity,
        plan,
        billingCycle,
        baseAmount: amount.baseAmount,
        discountType: parsed.data.discountType,
        discountValue: parsed.data.discountValue,
        discountAmount: amount.discountAmount,
        finalAmount: amount.finalAmount,
        status: "PENDING",
        provider: "MANUAL",
        receiptNumber: buildReceiptNumber(prefix),
        adminNote:
          parsed.data.adminNote ??
          (purchaseType === "PLAN"
            ? "Plan invoice created by admin."
            : `${getOwnerAddOnLabel(purchaseType)} invoice created by admin.`),
      },
      select: {
        id: true,
        receiptNumber: true,
      },
    });

    await tx.auditLog.create({
      data: {
        actorType: "ADMIN",
        actorId: admin.id,
        adminUserId: admin.id,
        action: "OWNER_PAYMENT_INVOICE_CREATED",
        entityType: "OwnerPlanPayment",
        entityId: payment.id,
        metadata: {
          ownerId: owner.id,
          purchaseType,
          plan,
          billingCycle,
          quantity,
          baseAmount: amount.baseAmount,
          discountType: parsed.data.discountType,
          discountValue: parsed.data.discountValue,
          discountAmount: amount.discountAmount,
          finalAmount: amount.finalAmount,
        },
      },
    });

    await createOwnerNotification(
      tx,
      {
        ...owner,
        planPayments: [
          {
            finalAmount: amount.finalAmount,
          },
        ],
      },
      {
        key: "PAYMENT_REMINDER",
        extraVariables: {
          paymentAmount: `Rs ${amount.finalAmount.toLocaleString("en-IN")}`,
          pendingPaymentCount: "1",
        },
        sentById: admin.id,
        adminNote: `Admin-created invoice ${payment.receiptNumber ?? payment.id}.`,
      },
    );

    return payment;
  });

  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/payments");
  revalidatePath("/admin/modules/revenue");
  revalidatePath(`/admin/owners/${owner.id}`);
  revalidatePath("/owner/dashboard");
  revalidatePath("/owner/packages");
  revalidatePath("/owner/payments");
  revalidatePath("/owner/notifications");

  const ownerName = owner.businessName ?? owner.displayName ?? owner.contactName ?? "Owner";

  return {
    ok: true,
    message: `${invoice.receiptNumber ?? "Invoice"} created for ${ownerName}.`,
  };
}

export async function updatePlatformPaymentSettings(
  _previousState: AdminPaymentSettingsActionState,
  formData: FormData,
): Promise<AdminPaymentSettingsActionState> {
  const admin = await getCurrentAdminUser();

  if (!admin) {
    return {
      ok: false,
      message: "No active admin user is available for this session.",
    };
  }

  const parsed = paymentSettingsSchema.safeParse({
    upiId: getText(formData, "upiId"),
    accountName: getText(formData, "accountName"),
    bankName: getText(formData, "bankName"),
    accountNumber: getText(formData, "accountNumber"),
    ifscCode: getText(formData, "ifscCode"),
    branchName: getText(formData, "branchName"),
    paymentQrUrl: getText(formData, "paymentQrUrl"),
    supportPhone: getText(formData, "supportPhone"),
    supportEmail: getText(formData, "supportEmail"),
    instructions: getText(formData, "instructions"),
    cashInstructions: getText(formData, "cashInstructions"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.flatten().formErrors[0] ?? "Please check payment settings.",
    };
  }

  const setting = await db.platformPaymentSetting.upsert({
    where: {
      key: OWNER_PAYMENT_SETTINGS_KEY,
    },
    update: {
      isActive: true,
      upiId: nullableText(parsed.data.upiId),
      accountName: nullableText(parsed.data.accountName),
      bankName: nullableText(parsed.data.bankName),
      accountNumber: nullableText(parsed.data.accountNumber),
      ifscCode: nullableText(parsed.data.ifscCode),
      branchName: nullableText(parsed.data.branchName),
      paymentQrUrl: nullableText(parsed.data.paymentQrUrl),
      supportPhone: nullableText(parsed.data.supportPhone),
      supportEmail: nullableText(parsed.data.supportEmail),
      instructions: nullableText(parsed.data.instructions),
      cashInstructions: nullableText(parsed.data.cashInstructions),
      updatedById: admin.id,
    },
    create: {
      key: OWNER_PAYMENT_SETTINGS_KEY,
      isActive: true,
      upiId: nullableText(parsed.data.upiId),
      accountName: nullableText(parsed.data.accountName),
      bankName: nullableText(parsed.data.bankName),
      accountNumber: nullableText(parsed.data.accountNumber),
      ifscCode: nullableText(parsed.data.ifscCode),
      branchName: nullableText(parsed.data.branchName),
      paymentQrUrl: nullableText(parsed.data.paymentQrUrl),
      supportPhone: nullableText(parsed.data.supportPhone),
      supportEmail: nullableText(parsed.data.supportEmail),
      instructions: nullableText(parsed.data.instructions),
      cashInstructions: nullableText(parsed.data.cashInstructions),
      updatedById: admin.id,
    },
  });

  await db.auditLog.create({
    data: {
      actorType: "ADMIN",
      actorId: admin.id,
      adminUserId: admin.id,
      action: "PLATFORM_PAYMENT_SETTINGS_UPDATED",
      entityType: "PlatformPaymentSetting",
      entityId: setting.id,
      metadata: {
        key: setting.key,
      },
    },
  });

  revalidatePath("/admin/payments");
  revalidatePath("/admin/modules/revenue");
  revalidatePath("/owner/payments");
  revalidatePath("/owner/packages");
  revalidatePath("/owner/dashboard");

  return {
    ok: true,
    message: "Payment instructions updated for owners.",
  };
}
