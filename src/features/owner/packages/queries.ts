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

  const [
    packageRequests,
    planPayments,
    activeProperties,
    totalLeads,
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
        plan: true,
        billingCycle: true,
        finalAmount: true,
        status: true,
        provider: true,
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
    db.lead.count({
      where: {
        ownerId: owner.id,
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
    usage: {
      activeProperties,
      totalLeads,
      exportedReadyLeads,
    },
    paymentInstructions,
  };
}
