import "server-only";
import { getCurrentOwnerProfile } from "@/server/auth/current-owner";
import { getPlatformPaymentInstructions } from "@/features/payments/platform-payment-settings";
import { db } from "@/server/db";

export type OwnerPackagePageData = NonNullable<
  Awaited<ReturnType<typeof getOwnerPackagePageData>>
>;

export async function getOwnerPackagePageData() {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return null;
  }

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const [
    packageRequests,
    planPayments,
    activeProperties,
    totalProperties,
    pendingReviewProperties,
    rejectedProperties,
    totalLeads,
    leadsThisMonth,
    newLeads,
    convertedLeads,
    exportedReadyLeads,
    paymentInstructions,
  ] = await Promise.all([
    db.ownerPackageRequest.findMany({
      where: {
        ownerId: owner.id,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 8,
      select: {
        id: true,
        requestedPlan: true,
        currentPlan: true,
        status: true,
        billingCycle: true,
        baseAmount: true,
        discountType: true,
        discountValue: true,
        discountAmount: true,
        finalAmount: true,
        discountNote: true,
        startsAt: true,
        expiresAt: true,
        message: true,
        adminNote: true,
        reviewedAt: true,
        createdAt: true,
        payments: {
          orderBy: {
            createdAt: "desc",
          },
          take: 1,
          select: {
            id: true,
            receiptNumber: true,
            status: true,
            provider: true,
            finalAmount: true,
            providerOrderId: true,
            providerPaymentId: true,
            paidAt: true,
            createdAt: true,
          },
        },
      },
    }),
    db.ownerPlanPayment.findMany({
      where: {
        ownerId: owner.id,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 8,
      select: {
        id: true,
        purchaseType: true,
        quantity: true,
        addOnCode: true,
        plan: true,
        billingCycle: true,
        baseAmount: true,
        discountAmount: true,
        finalAmount: true,
        status: true,
        provider: true,
        providerOrderId: true,
        providerPaymentId: true,
        manualPaymentMethod: true,
        paymentReference: true,
        ownerPaymentNote: true,
        paymentSubmittedAt: true,
        receiptNumber: true,
        paidAt: true,
        expiresAt: true,
        createdAt: true,
      },
    }),
    db.property.count({
      where: {
        ownerId: owner.id,
        status: "APPROVED",
      },
    }),
    db.property.count({
      where: {
        ownerId: owner.id,
        status: {
          not: "ARCHIVED",
        },
      },
    }),
    db.property.count({
      where: {
        ownerId: owner.id,
        status: "PENDING_REVIEW",
      },
    }),
    db.property.count({
      where: {
        ownerId: owner.id,
        status: "REJECTED",
      },
    }),
    db.lead.count({
      where: {
        ownerId: owner.id,
      },
    }),
    db.lead.count({
      where: {
        ownerId: owner.id,
        createdAt: {
          gte: monthStart,
        },
      },
    }),
    db.lead.count({
      where: {
        ownerId: owner.id,
        status: "NEW",
      },
    }),
    db.lead.count({
      where: {
        ownerId: owner.id,
        status: {
          in: ["BOOKED", "CONVERTED"],
        },
      },
    }),
    db.lead.count({
      where: {
        ownerId: owner.id,
        status: {
          in: ["CONTACTED", "VISIT_SCHEDULED", "BOOKED", "CONVERTED"],
        },
      },
    }),
    getPlatformPaymentInstructions(),
  ]);

  return {
    owner,
    packageRequests,
    planPayments,
    pendingRequest: packageRequests.find((request) => request.status === "PENDING") ?? null,
    pendingPayments: planPayments.filter((payment) => payment.status === "PENDING"),
    retryPayments: planPayments.filter((payment) =>
      ["FAILED", "CANCELLED", "EXPIRED"].includes(payment.status),
    ),
    addOns: {
      pgVerificationPayment:
        planPayments.find(
          (payment) =>
            payment.purchaseType === "PG_VERIFICATION" &&
            ["PENDING", "PAID"].includes(payment.status),
        ) ?? null,
      pendingExtraPropertyPayment:
        planPayments.find(
          (payment) => payment.purchaseType === "EXTRA_PROPERTY" && payment.status === "PENDING",
        ) ?? null,
    },
    usage: {
      activeProperties,
      totalProperties,
      pendingReviewProperties,
      rejectedProperties,
      totalLeads,
      leadsThisMonth,
      newLeads,
      convertedLeads,
      exportedReadyLeads,
    },
    paymentInstructions,
  };
}
