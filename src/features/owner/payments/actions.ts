"use server";

import { revalidatePath } from "next/cache";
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

const submitManualPaymentSchema = z.object({
  paymentId: z.string().min(1),
  manualPaymentMethod: z.enum(["UPI", "BANK_TRANSFER", "CASH", "OTHER"]),
  paymentReference: z
    .string()
    .trim()
    .min(3, "Enter UTR, transaction ID, receipt number, or reference.")
    .max(120, "Payment reference should be 120 characters or less."),
  ownerPaymentNote: z
    .string()
    .trim()
    .max(300, "Payment note should be 300 characters or less.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
});

const requestAddOnPaymentSchema = z.object({
  addOnType: z.enum(["PG_VERIFICATION", "EXTRA_PROPERTY"]),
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
  revalidatePath("/owner/dashboard");
  revalidatePath("/owner/profile");
  revalidatePath("/admin/payments");
  revalidatePath("/admin/modules/revenue");
  revalidatePath("/admin/owners/package-requests");
  revalidatePath(`/admin/owners/${ownerId}`);
}

export async function submitOwnerManualPaymentReference(
  _previousState: OwnerPaymentActionState,
  formData: FormData,
): Promise<OwnerPaymentActionState> {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return {
      ok: false,
      message: "No active owner profile is available for this session.",
    };
  }

  const parsed = submitManualPaymentSchema.safeParse({
    paymentId: getText(formData, "paymentId"),
    manualPaymentMethod: getText(formData, "manualPaymentMethod"),
    paymentReference: getText(formData, "paymentReference"),
    ownerPaymentNote: getText(formData, "ownerPaymentNote"),
  });

  if (!parsed.success) {
    const flattened = parsed.error.flatten();
    const fieldMessage = Object.values(flattened.fieldErrors).flat()[0];

    return {
      ok: false,
      message: fieldMessage ?? flattened.formErrors[0] ?? "Please check payment details.",
    };
  }

  const payment = await db.ownerPlanPayment.findFirst({
    where: {
      id: parsed.data.paymentId,
      ownerId: owner.id,
    },
    select: {
      id: true,
      status: true,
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
      message: "Only pending invoices can be updated by owner.",
    };
  }

  await db.ownerPlanPayment.update({
    where: {
      id: payment.id,
    },
    data: {
      manualPaymentMethod: parsed.data.manualPaymentMethod,
      paymentReference: parsed.data.paymentReference,
      ownerPaymentNote: parsed.data.ownerPaymentNote ?? null,
      paymentSubmittedAt: new Date(),
    },
  });

  revalidatePath("/owner/payments");
  revalidatePath("/owner/packages");
  revalidatePath("/owner/dashboard");
  revalidatePath("/admin/payments");
  revalidatePath("/admin/owners/package-requests");
  revalidatePath(`/admin/owners/${owner.id}`);

  return {
    ok: true,
    message: "Payment reference submitted. CRIBLY admin will verify and activate your plan.",
  };
}

export async function requestOwnerAddOnPayment(formData: FormData) {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return;
  }

  const parsed = requestAddOnPaymentSchema.safeParse({
    addOnType: getText(formData, "addOnType"),
  });

  if (!parsed.success) {
    return;
  }

  const amount = getOwnerAddOnAmount(owner.plan, parsed.data.addOnType);

  if (!amount || amount <= 0) {
    return;
  }

  const existingPendingPayment = await db.ownerPlanPayment.findFirst({
    where: {
      ownerId: owner.id,
      status: "PENDING",
      purchaseType: parsed.data.addOnType,
    },
    select: {
      id: true,
    },
  });

  if (existingPendingPayment) {
    revalidateOwnerPaymentPaths(owner.id);
    return;
  }

  await db.ownerPlanPayment.create({
    data: {
      ownerId: owner.id,
      purchaseType: parsed.data.addOnType,
      addOnCode: parsed.data.addOnType,
      quantity: 1,
      plan: owner.plan,
      billingCycle: owner.billingCycle,
      baseAmount: amount,
      discountAmount: 0,
      finalAmount: amount,
      status: "PENDING",
      provider: "MANUAL",
      receiptNumber: buildReceiptNumber(parsed.data.addOnType === "PG_VERIFICATION" ? "VRF" : "EXT"),
      adminNote: `${getOwnerAddOnLabel(parsed.data.addOnType)} invoice created by owner.`,
    },
  });

  revalidateOwnerPaymentPaths(owner.id);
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
      message: "Razorpay keys are not configured yet. Use manual payment for now.",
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

  if (payment.status !== "PENDING") {
    return {
      ok: false,
      message: "Only pending invoices can be paid online.",
    };
  }

  const receiptNumber = payment.receiptNumber ?? buildReceiptNumber("RZP");
  let orderId = payment.providerOrderId;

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
        message: "Unable to create Razorpay order. Please use manual payment for now.",
      };
    }
  }

  await db.ownerPlanPayment.update({
    where: {
      id: payment.id,
    },
    data: {
      provider: "RAZORPAY",
      providerOrderId: orderId,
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
