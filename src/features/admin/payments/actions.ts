"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { updateOwnerPlanPaymentStatus } from "@/features/admin/owners/actions";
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
import { getCurrentAdminUser } from "@/server/auth/current-admin";
import { db } from "@/server/db";

const emptyState = {
  ok: false,
  message: "",
};

export type AdminCreateOwnerInvoiceActionState = {
  ok: boolean;
  message: string;
};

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

function buildReceiptNumber(prefix = "INV") {
  return `CRB-${prefix}-${Date.now().toString(36).toUpperCase()}`;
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
        provider: "RAZORPAY",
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
  revalidatePath("/owner/subscription");
  revalidatePath("/owner/notifications");

  const ownerName = owner.businessName ?? owner.displayName ?? owner.contactName ?? "Owner";

  return {
    ok: true,
    message: `${invoice.receiptNumber ?? "Invoice"} created for ${ownerName}.`,
  };
}
