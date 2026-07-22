import "server-only";
import { db } from "@/server/db";

export type AdminPackageRequestItem = Awaited<
  ReturnType<typeof getAdminPackageRequests>
>[number];

export async function getAdminPackageRequests() {
  const requests = await db.ownerPackageRequest.findMany({
    orderBy: [
      {
        status: "asc",
      },
      {
        createdAt: "desc",
      },
    ],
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
      owner: {
        select: {
          id: true,
          businessName: true,
          displayName: true,
          contactName: true,
          contactPhone: true,
          contactEmail: true,
          plan: true,
          propertyLimit: true,
          whatsappLeadAccess: true,
          leadExportAccess: true,
          billingCycle: true,
          planBaseAmount: true,
          planDiscountAmount: true,
          planFinalAmount: true,
          planStartedAt: true,
          planExpiresAt: true,
          user: {
            select: {
              name: true,
              email: true,
              phone: true,
            },
          },
          _count: {
            select: {
              properties: true,
              leads: true,
            },
          },
        },
      },
      reviewedBy: {
        select: {
          name: true,
          email: true,
        },
      },
      payments: {
        orderBy: {
          createdAt: "desc",
        },
        take: 1,
        select: {
          id: true,
          status: true,
          provider: true,
          manualPaymentMethod: true,
          paymentReference: true,
          ownerPaymentNote: true,
          paymentSubmittedAt: true,
          receiptNumber: true,
          baseAmount: true,
          discountAmount: true,
          finalAmount: true,
          paidAt: true,
          expiresAt: true,
          createdAt: true,
        },
      },
    },
  });

  return requests.map((request) => ({
    ...request,
    ownerName:
      request.owner.businessName ??
      request.owner.displayName ??
      request.owner.contactName ??
      request.owner.user.name ??
      "Owner",
  }));
}
