"use server";

import { revalidatePath } from "next/cache";
import type { OwnerPaymentStatus } from "@prisma/client";
import { z } from "zod";
import {
  getOwnerAddOnAmount,
  getOwnerAddOnLabel,
} from "@/features/owner/packages/package-plans";
import {
  activatePaidOwnerPayment,
  ownerPaymentActivationSelect,
} from "@/features/payments/owner-payment-activation";
import {
  createRazorpayOrder,
  getRazorpayKeyId,
  isRazorpayConfigured,
  verifyRazorpayPaymentSignature,
} from "@/features/payments/razorpay";
import { getOwnerPurchaseTypeLabel } from "@/features/payments/owner-payment-types";
import { getCurrentOwnerProfile } from "@/server/auth/current-owner";
import { db } from "@/server/db";

export type OwnerPaymentActionState = {
  ok: boolean;
  message: string;
};

export type OwnerAddOnPaymentResult = {
  ok: boolean;
  message: string;
  paymentId?: string;
};

const requestAddOnPaymentSchema = z.object({
  addOnType: z.enum(["PG_VERIFICATION", "EXTRA_PROPERTY"]),
  quantity: z.coerce.number().int().min(1).max(25).default(1),
});

const createRazorpayOrderSchema = z.object({
  paymentId: z.string().min(1),
});

const verifyRazorpayPaymentSchema = z.object({
  paymentId: z.string().min(1),
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
});

const retryablePaymentStatuses: OwnerPaymentStatus[] = ["PENDING", "FAILED", "CANCELLED", "EXPIRED"];

function getText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function buildReceiptNumber(prefix = "OWN") {
  return `CRB-${prefix}-${Date.now().toString(36).toUpperCase()}`;
}

function revalidateOwnerPaymentPaths(ownerId: string) {
  revalidatePath("/owner/payments");
  revalidatePath("/owner/packages");
  revalidatePath("/owner/subscription");
  revalidatePath("/owner/dashboard");
  revalidatePath("/owner/profile");
  revalidatePath("/admin/payments");
  revalidatePath("/admin/modules/revenue");
  revalidatePath("/admin/owners/package-requests");
  revalidatePath(`/admin/owners/${ownerId}`);
}

export async function requestOwnerAddOnPayment(formData: FormData): Promise<OwnerAddOnPaymentResult> {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return {
      ok: false,
      message: "No active owner profile is available for this session.",
    };
  }

  const parsed = requestAddOnPaymentSchema.safeParse({
    addOnType: getText(formData, "addOnType"),
    quantity: getText(formData, "quantity") || "1",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Please check add-on details.",
    };
  }

  const quantity = parsed.data.addOnType === "EXTRA_PROPERTY" ? parsed.data.quantity : 1;
  const unitAmount = getOwnerAddOnAmount(owner.plan, parsed.data.addOnType);
  const amount = unitAmount ? unitAmount * quantity : unitAmount;

  if (!amount || amount <= 0) {
    return {
      ok: false,
      message: "This add-on is available only for paid plans.",
    };
  }

  const existingPayment = await db.ownerPlanPayment.findFirst({
    where: {
      ownerId: owner.id,
      purchaseType: parsed.data.addOnType,
      status: {
        in: parsed.data.addOnType === "PG_VERIFICATION" ? ["PENDING", "PAID"] : ["PENDING"],
      },
    },
    select: {
      id: true,
    },
  });

  if (existingPayment) {
    revalidateOwnerPaymentPaths(owner.id);
    return {
      ok: false,
      message:
        parsed.data.addOnType === "PG_VERIFICATION"
          ? "PG Verification Inspection is already purchased or pending payment."
          : "You already have a pending Extra Property Slot payment.",
    };
  }

  const payment = await db.ownerPlanPayment.create({
    data: {
      ownerId: owner.id,
      purchaseType: parsed.data.addOnType,
      addOnCode: parsed.data.addOnType,
      quantity,
      plan: owner.plan,
      billingCycle: owner.billingCycle,
      baseAmount: amount,
      discountAmount: 0,
      finalAmount: amount,
      status: "PENDING",
      provider: "RAZORPAY",
      receiptNumber: buildReceiptNumber(parsed.data.addOnType === "PG_VERIFICATION" ? "VRF" : "EXT"),
      adminNote: `${getOwnerAddOnLabel(parsed.data.addOnType)} invoice created by owner.`,
    },
    select: {
      id: true,
    },
  });

  revalidateOwnerPaymentPaths(owner.id);

  return {
    ok: true,
    message: "Razorpay payment is ready.",
    paymentId: payment.id,
  };
}

export type OwnerRazorpayOrderResult = {
  ok: boolean;
  message: string;
  paymentId?: string;
  keyId?: string;
  orderId?: string;
  amount?: number;
  currency?: string;
  ownerName?: string | null;
  ownerEmail?: string | null;
  ownerPhone?: string | null;
  description?: string;
};

export async function createOwnerRazorpayOrder(
  formData: FormData,
): Promise<OwnerRazorpayOrderResult> {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return {
      ok: false,
      message: "No active owner profile is available for this session.",
    };
  }

  if (!isRazorpayConfigured()) {
    return {
      ok: false,
      message: "Razorpay keys are not configured yet. Please contact CRIBLY support.",
    };
  }

  const parsed = createRazorpayOrderSchema.safeParse({
    paymentId: getText(formData, "paymentId"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Please check payment details.",
    };
  }

  const payment = await db.ownerPlanPayment.findFirst({
    where: {
      id: parsed.data.paymentId,
      ownerId: owner.id,
    },
    select: {
      id: true,
      receiptNumber: true,
      purchaseType: true,
      finalAmount: true,
      status: true,
      providerOrderId: true,
    },
  });

  if (!payment) {
    return {
      ok: false,
      message: "Payment record not found.",
    };
  }

  if (!retryablePaymentStatuses.includes(payment.status)) {
    return {
      ok: false,
      message: "This invoice cannot be paid again.",
    };
  }

  const receiptNumber = payment.receiptNumber ?? buildReceiptNumber("RZP");
  let orderId = payment.status === "PENDING" ? payment.providerOrderId : null;

  if (!orderId) {
    try {
      const order = await createRazorpayOrder({
        amountInRupees: payment.finalAmount,
        receipt: receiptNumber,
        notes: {
          paymentId: payment.id,
          ownerId: owner.id,
          purchaseType: payment.purchaseType,
        },
      });
      orderId = order.id;
    } catch {
      return {
        ok: false,
        message: "Unable to create Razorpay order. Please try again.",
      };
    }
  }

  await db.ownerPlanPayment.update({
    where: {
      id: payment.id,
    },
    data: {
      provider: "RAZORPAY",
      status: "PENDING",
      providerOrderId: orderId,
      providerPaymentId: null,
      providerSignature: null,
      paymentReference: null,
      paymentSubmittedAt: null,
      receiptNumber,
    },
  });

  return {
    ok: true,
    message: "Razorpay order ready.",
    paymentId: payment.id,
    keyId: getRazorpayKeyId(),
    orderId,
    amount: payment.finalAmount * 100,
    currency: "INR",
    ownerName: owner.contactName ?? owner.displayName ?? owner.businessName,
    ownerEmail: owner.contactEmail,
    ownerPhone: owner.contactPhone,
    description: getOwnerPurchaseTypeLabel(payment.purchaseType),
  };
}

export async function verifyOwnerRazorpayPayment(
  formData: FormData,
): Promise<OwnerPaymentActionState> {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return {
      ok: false,
      message: "No active owner profile is available for this session.",
    };
  }

  const parsed = verifyRazorpayPaymentSchema.safeParse({
    paymentId: getText(formData, "paymentId"),
    razorpayOrderId: getText(formData, "razorpayOrderId"),
    razorpayPaymentId: getText(formData, "razorpayPaymentId"),
    razorpaySignature: getText(formData, "razorpaySignature"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Razorpay response is incomplete.",
    };
  }

  const signatureOk = verifyRazorpayPaymentSignature({
    orderId: parsed.data.razorpayOrderId,
    paymentId: parsed.data.razorpayPaymentId,
    signature: parsed.data.razorpaySignature,
  });

  if (!signatureOk) {
    return {
      ok: false,
      message: "Razorpay signature verification failed.",
    };
  }

  const payment = await db.ownerPlanPayment.findFirst({
    where: {
      id: parsed.data.paymentId,
      ownerId: owner.id,
    },
    select: {
      ...ownerPaymentActivationSelect,
      status: true,
      providerOrderId: true,
    },
  });

  if (!payment) {
    return {
      ok: false,
      message: "Payment record not found.",
    };
  }

  if (payment.providerOrderId !== parsed.data.razorpayOrderId) {
    return {
      ok: false,
      message: "Razorpay order does not match this invoice.",
    };
  }

  if (payment.status === "PAID") {
    return {
      ok: true,
      message: "Payment is already verified.",
    };
  }

  if (payment.status !== "PENDING") {
    return {
      ok: false,
      message: "This invoice is no longer pending.",
    };
  }

  const paidAt = new Date();

  await db.$transaction(async (tx) => {
    await tx.ownerPlanPayment.update({
      where: {
        id: payment.id,
      },
      data: {
        provider: "RAZORPAY",
        providerPaymentId: parsed.data.razorpayPaymentId,
        providerSignature: parsed.data.razorpaySignature,
        paymentReference: parsed.data.razorpayPaymentId,
        paymentSubmittedAt: paidAt,
      },
    });

    await activatePaidOwnerPayment(tx, payment, paidAt);

    await tx.auditLog.create({
      data: {
        actorType: "OWNER",
        actorId: owner.id,
        action: "OWNER_RAZORPAY_PAYMENT_VERIFIED",
        entityType: "OwnerPlanPayment",
        entityId: payment.id,
        metadata: {
          ownerId: owner.id,
          purchaseType: payment.purchaseType,
          plan: payment.plan,
          billingCycle: payment.billingCycle,
          finalAmount: payment.finalAmount,
          providerOrderId: parsed.data.razorpayOrderId,
          providerPaymentId: parsed.data.razorpayPaymentId,
        },
      },
    });
  });

  revalidateOwnerPaymentPaths(owner.id);

  return {
    ok: true,
    message: "Payment verified successfully.",
  };
}
