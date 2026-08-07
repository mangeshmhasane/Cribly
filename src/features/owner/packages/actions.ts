"use server";

import { revalidatePath } from "next/cache";
import type { BillingCycle, OwnerPlan } from "@prisma/client";
import { z } from "zod";
import { getCurrentOwnerProfile } from "@/server/auth/current-owner";
import { db } from "@/server/db";
import {
  billingCycles,
  calculateDiscountAmount,
  calculatePackageAmount,
  getOwnerAddOnAmount,
  getOwnerAddOnLabel,
  ownerPackagePlans,
} from "./package-plans";

export type OwnerPackageActionState = {
  ok: boolean;
  message: string;
  paymentId?: string;
};

export type OwnerCouponValidationState = {
  ok: boolean;
  message: string;
  couponCode?: string;
  requestedPlan?: OwnerPlan;
  billingCycle?: BillingCycle;
  baseAmount?: number;
  discountAmount?: number;
  finalAmount?: number;
};

const requestPackageSchema = z.object({
  requestedPlan: z.enum(ownerPackagePlans),
  billingCycle: z.enum(billingCycles),
  couponCode: z
    .string()
    .trim()
    .max(40, "Coupon code should be 40 characters or less.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value.toUpperCase() : undefined)),
  message: z
    .string()
    .trim()
    .max(500, "Message should be 500 characters or less.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
});

const checkoutAddOnsSchema = z.object({
  includePgVerification: z.boolean(),
  extraPropertyQuantity: z.coerce.number().int().min(0).max(25),
});

function getText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function buildReceiptNumber(prefix = "SUB") {
  return `CRB-${prefix}-${Date.now().toString(36).toUpperCase()}`;
}

function csvMatches(value: string, selected: string) {
  if (value === "ALL") {
    return true;
  }

  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .includes(selected);
}

function parseCheckoutAddOns(formData: FormData) {
  const parsed = checkoutAddOnsSchema.safeParse({
    includePgVerification: getText(formData, "includePgVerification") === "on",
    extraPropertyQuantity: getText(formData, "includeExtraProperty") === "on"
      ? getText(formData, "extraPropertyQuantity")
      : "0",
  });

  if (!parsed.success) {
    return {
      includePgVerification: false,
      extraPropertyQuantity: 0,
    };
  }

  return parsed.data;
}

async function getValidatedCoupon(args: {
  ownerId: string;
  code?: string;
  requestedPlan: OwnerPlan;
  billingCycle: BillingCycle;
  baseAmount: number;
}) {
  if (!args.code) {
    return {
      coupon: null,
      discountAmount: 0,
    };
  }

  const now = new Date();
  const coupon = await db.ownerCoupon.findUnique({
    where: {
      code: args.code,
    },
    select: {
      id: true,
      code: true,
      discountType: true,
      discountValue: true,
      maxUses: true,
      perOwnerLimit: true,
      applicablePlans: true,
      applicableBillingCycles: true,
      startsAt: true,
      expiresAt: true,
      isActive: true,
      _count: {
        select: {
          payments: true,
        },
      },
    },
  });

  if (!coupon || !coupon.isActive) {
    return {
      error: "This coupon is not active.",
    };
  }

  if (coupon.startsAt && coupon.startsAt > now) {
    return {
      error: "This coupon is not active yet.",
    };
  }

  if (coupon.expiresAt && coupon.expiresAt < now) {
    return {
      error: "This coupon has expired.",
    };
  }

  if (!csvMatches(coupon.applicablePlans, args.requestedPlan)) {
    return {
      error: "This coupon is not valid for the selected plan.",
    };
  }

  if (!csvMatches(coupon.applicableBillingCycles, args.billingCycle)) {
    return {
      error: "This coupon is not valid for the selected billing cycle.",
    };
  }

  if (coupon.maxUses !== null && coupon._count.payments >= coupon.maxUses) {
    return {
      error: "This coupon usage limit is over.",
    };
  }

  const ownerUseCount = await db.ownerPlanPayment.count({
    where: {
      ownerId: args.ownerId,
      couponId: coupon.id,
    },
  });

  if (ownerUseCount >= coupon.perOwnerLimit) {
    return {
      error: "This coupon has already been used for your account.",
    };
  }

  return {
    coupon,
    discountAmount: calculateDiscountAmount(
      args.baseAmount,
      coupon.discountType,
      coupon.discountValue,
    ),
  };
}

export async function validateOwnerSubscriptionCoupon(
  _previousState: OwnerCouponValidationState,
  formData: FormData,
): Promise<OwnerCouponValidationState> {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return {
      ok: false,
      message: "No owner profile is available for this session.",
    };
  }

  const parsed = requestPackageSchema.safeParse({
    requestedPlan: getText(formData, "requestedPlan"),
    billingCycle: getText(formData, "billingCycle"),
    couponCode: getText(formData, "couponCode"),
    message: getText(formData, "message"),
  });

  if (!parsed.success || !parsed.data.couponCode) {
    return {
      ok: false,
      message: "Enter a coupon code first.",
    };
  }

  const amount = calculatePackageAmount({
    plan: parsed.data.requestedPlan,
    billingCycle: parsed.data.billingCycle,
  });
  const couponResult = await getValidatedCoupon({
    ownerId: owner.id,
    code: parsed.data.couponCode,
    requestedPlan: parsed.data.requestedPlan,
    billingCycle: parsed.data.billingCycle,
    baseAmount: amount.baseAmount,
  });

  if ("error" in couponResult) {
    return {
      ok: false,
      message: couponResult.error ?? "Coupon could not be applied.",
    };
  }

  return {
    ok: true,
    message: `${couponResult.coupon?.code} applied. Discount will be used when you proceed to checkout.`,
    couponCode: couponResult.coupon?.code,
    requestedPlan: parsed.data.requestedPlan,
    billingCycle: parsed.data.billingCycle,
    baseAmount: amount.baseAmount,
    discountAmount: couponResult.discountAmount,
    finalAmount: Math.max(amount.baseAmount - couponResult.discountAmount, 0),
  };
}

export async function requestOwnerPackageUpgrade(
  _previousState: OwnerPackageActionState,
  formData: FormData,
): Promise<OwnerPackageActionState> {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return {
      ok: false,
      message: "No owner profile is available for this session.",
    };
  }

  const parsed = requestPackageSchema.safeParse({
    requestedPlan: getText(formData, "requestedPlan"),
    billingCycle: getText(formData, "billingCycle"),
    couponCode: getText(formData, "couponCode"),
    message: getText(formData, "message"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.flatten().formErrors[0] ?? "Please check subscription approval details.",
    };
  }

  if (parsed.data.requestedPlan === owner.plan) {
    const ownerCycle = owner.billingCycle ?? "MONTHLY";
    if (parsed.data.billingCycle === ownerCycle) {
      return {
        ok: false,
      message: "You are already on this subscription and billing cycle.",
      };
    }
  }

  if (parsed.data.requestedPlan === "FREE") {
    return {
      ok: false,
      message: "Free plan does not need online payment.",
    };
  }

  const pendingPlanInvoice = await db.ownerPlanPayment.findFirst({
    where: {
      ownerId: owner.id,
      purchaseType: "PLAN",
      status: "PENDING",
    },
    select: {
      id: true,
    },
  });

  if (pendingPlanInvoice) {
    return {
      ok: false,
      message: "You already have a pending subscription invoice. Please pay it before choosing another plan.",
    };
  }

  const amount = calculatePackageAmount({
    plan: parsed.data.requestedPlan,
    billingCycle: parsed.data.billingCycle,
  });
  const couponResult = await getValidatedCoupon({
    ownerId: owner.id,
    code: parsed.data.couponCode,
    requestedPlan: parsed.data.requestedPlan,
    billingCycle: parsed.data.billingCycle,
    baseAmount: amount.baseAmount,
  });

  if ("error" in couponResult) {
    return {
      ok: false,
      message: couponResult.error ?? "Coupon could not be applied.",
    };
  }

  const finalAmount = Math.max(amount.baseAmount - couponResult.discountAmount, 0);
  const addOns = parseCheckoutAddOns(formData);
  const addOnPayments: Array<{
    purchaseType: "PG_VERIFICATION" | "EXTRA_PROPERTY";
    addOnCode: "PG_VERIFICATION" | "EXTRA_PROPERTY";
    quantity: number;
    amount: number;
  }> = [];

  if (addOns.includePgVerification) {
    const existingPgVerificationPayment = await db.ownerPlanPayment.findFirst({
      where: {
        ownerId: owner.id,
        purchaseType: "PG_VERIFICATION",
        status: {
          in: ["PENDING", "PAID"],
        },
      },
      select: {
        id: true,
      },
    });
    const pgVerificationAmount = getOwnerAddOnAmount(parsed.data.requestedPlan, "PG_VERIFICATION");

    if (!existingPgVerificationPayment && pgVerificationAmount && pgVerificationAmount > 0) {
      addOnPayments.push({
        purchaseType: "PG_VERIFICATION",
        addOnCode: "PG_VERIFICATION",
        quantity: 1,
        amount: pgVerificationAmount,
      });
    }
  }

  if (addOns.extraPropertyQuantity > 0) {
    const extraPropertyAmount = getOwnerAddOnAmount(parsed.data.requestedPlan, "EXTRA_PROPERTY");

    if (extraPropertyAmount && extraPropertyAmount > 0) {
      addOnPayments.push({
        purchaseType: "EXTRA_PROPERTY",
        addOnCode: "EXTRA_PROPERTY",
        quantity: addOns.extraPropertyQuantity,
        amount: extraPropertyAmount * addOns.extraPropertyQuantity,
      });
    }
  }

  const planPayment = await db.$transaction(async (tx) => {
    const createdPlanPayment = await tx.ownerPlanPayment.create({
      data: {
        ownerId: owner.id,
        purchaseType: "PLAN",
        quantity: 1,
        plan: parsed.data.requestedPlan,
        billingCycle: parsed.data.billingCycle,
        baseAmount: amount.baseAmount,
        discountType: couponResult.coupon?.discountType ?? "NONE",
        discountValue: couponResult.coupon?.discountValue ?? 0,
        discountAmount: couponResult.discountAmount,
        finalAmount,
        status: "PENDING",
        provider: "RAZORPAY",
        receiptNumber: buildReceiptNumber("SUB"),
        couponId: couponResult.coupon?.id,
        couponCode: couponResult.coupon?.code,
        adminNote: parsed.data.message
          ? `Owner note: ${parsed.data.message}`
          : "Subscription invoice created by owner.",
      },
      select: {
        id: true,
      },
    });

    for (const addOnPayment of addOnPayments) {
      await tx.ownerPlanPayment.create({
        data: {
          ownerId: owner.id,
          purchaseType: addOnPayment.purchaseType,
          addOnCode: addOnPayment.addOnCode,
          quantity: addOnPayment.quantity,
          plan: parsed.data.requestedPlan,
          billingCycle: parsed.data.billingCycle,
          baseAmount: addOnPayment.amount,
          discountAmount: 0,
          finalAmount: addOnPayment.amount,
          status: "PENDING",
          provider: "RAZORPAY",
          receiptNumber: buildReceiptNumber(addOnPayment.addOnCode === "PG_VERIFICATION" ? "VRF" : "EXT"),
          adminNote: `${getOwnerAddOnLabel(addOnPayment.addOnCode)} invoice created with subscription checkout.`,
        },
      });
    }

    return createdPlanPayment;
  });

  revalidatePath("/owner/subscription");
  revalidatePath("/owner/profile");
  revalidatePath("/owner/dashboard");
  revalidatePath("/admin/payments");
  revalidatePath("/admin/modules/revenue");
  revalidatePath("/admin/dashboard");

  return {
    ok: true,
    paymentId: planPayment.id,
    message:
      addOnPayments.length > 0
        ? "Razorpay invoices created for your subscription and selected add-ons. Please complete online payment to activate them."
        : "Razorpay invoice created. Please complete online payment to activate your subscription.",
  };
}
