import "server-only";
import type {
  BillingCycle,
  DiscountType,
  OwnerPlan,
  OwnerPurchaseType,
  Prisma,
} from "@prisma/client";
import {
  getPlanExpiryDate,
  ownerPackagePlanConfig,
} from "@/features/owner/packages/package-plans";

export type OwnerPaymentActivationRecord = {
  id: string;
  ownerId: string;
  packageRequestId: string | null;
  purchaseType: OwnerPurchaseType;
  quantity: number;
  plan: OwnerPlan;
  billingCycle: BillingCycle;
  baseAmount: number;
  discountType: DiscountType;
  discountValue: number;
  discountAmount: number;
  finalAmount: number;
  owner: {
    propertyLimit: number;
    planExpiresAt: Date | null;
  };
};

export const ownerPaymentActivationSelect = {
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
  owner: {
    select: {
      propertyLimit: true,
      planExpiresAt: true,
    },
  },
} satisfies Prisma.OwnerPlanPaymentSelect;

export async function activatePaidOwnerPayment(
  tx: Prisma.TransactionClient,
  payment: OwnerPaymentActivationRecord,
  paidAt: Date,
  adminNote = "Razorpay payment verified.",
) {
  if (payment.purchaseType === "PLAN") {
    const planConfig = ownerPackagePlanConfig[payment.plan];
    const expiresAt = getPlanExpiryDate(paidAt, payment.billingCycle);

    await tx.ownerPlanPayment.update({
      where: {
        id: payment.id,
      },
      data: {
        status: "PAID",
        paidAt,
        expiresAt,
        adminNote: `${adminNote} Plan activated automatically.`,
      },
    });

    if (payment.packageRequestId) {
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
          adminNote: `${adminNote} Package activated automatically.`,
          reviewedAt: paidAt,
        },
      });
    }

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
        discountNote: adminNote,
        planStartedAt: paidAt,
        planExpiresAt: expiresAt,
      },
    });

    return;
  }

  if (payment.purchaseType === "EXTRA_PROPERTY") {
    await tx.ownerPlanPayment.update({
      where: {
        id: payment.id,
      },
      data: {
        status: "PAID",
        paidAt,
        expiresAt: payment.owner.planExpiresAt,
        adminNote: `${adminNote} Extra property slot activated.`,
      },
    });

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

    return;
  }

  await tx.ownerPlanPayment.update({
    where: {
      id: payment.id,
    },
    data: {
      status: "PAID",
      paidAt,
      adminNote: `${adminNote} PG verification inspection payment received.`,
    },
  });
}
