"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  markOwnerPlanPaymentPaid,
  updateOwnerPlanPaymentStatus,
} from "@/features/admin/owners/actions";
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

function getText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function nullableText(value: string | undefined) {
  return value && value.length > 0 ? value : null;
}

export async function markOwnerPlanPaymentPaidFromOperations(formData: FormData) {
  await markOwnerPlanPaymentPaid(emptyState, formData);

  revalidatePath("/admin/payments");
}

export async function updateOwnerPlanPaymentStatusFromOperations(formData: FormData) {
  await updateOwnerPlanPaymentStatus(emptyState, formData);

  revalidatePath("/admin/payments");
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
  revalidatePath("/owner/payments");
  revalidatePath("/owner/packages");
  revalidatePath("/owner/dashboard");

  return {
    ok: true,
    message: "Payment instructions updated for owners.",
  };
}
