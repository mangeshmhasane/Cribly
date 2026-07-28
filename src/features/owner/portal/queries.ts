import "server-only";
import { getPlatformPaymentInstructions } from "@/features/payments/platform-payment-settings";
import { db } from "@/server/db";
import { getCurrentOwnerProfile } from "@/server/auth/current-owner";

export async function getOwnerVisitBookingsPageData() {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return null;
  }

  const [visits, statusCounts] = await Promise.all([
    db.visitBooking.findMany({
      where: {
        ownerId: owner.id,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 50,
      select: {
        id: true,
        name: true,
        phone: true,
        status: true,
        preferredAt: true,
        createdAt: true,
        property: {
          select: {
            title: true,
            locality: true,
            city: true,
          },
        },
      },
    }),
    db.visitBooking.groupBy({
      by: ["status"],
      where: {
        ownerId: owner.id,
      },
      _count: {
        _all: true,
      },
    }),
  ]);

  return {
    owner,
    visits,
    statusCounts: statusCounts.map((row) => ({
      status: row.status,
      count: row._count._all,
    })),
  };
}

export async function getOwnerPaymentsPageData() {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return null;
  }

  const [packageRequests, planPayments, activeProperties, totalLeads, paymentInstructions] = await Promise.all([
    db.ownerPackageRequest.findMany({
      where: {
        ownerId: owner.id,
      },
      orderBy: {
        createdAt: "desc",
      },
      select: {
        id: true,
        currentPlan: true,
        requestedPlan: true,
        status: true,
        billingCycle: true,
        baseAmount: true,
        discountAmount: true,
        finalAmount: true,
        startsAt: true,
        expiresAt: true,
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
      take: 20,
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
        manualPaymentMethod: true,
        paymentReference: true,
        ownerPaymentNote: true,
        paymentSubmittedAt: true,
        receiptNumber: true,
        providerOrderId: true,
        providerPaymentId: true,
        adminNote: true,
        paidAt: true,
        expiresAt: true,
        createdAt: true,
        packageRequest: {
          select: {
            status: true,
            requestedPlan: true,
          },
        },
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
    getPlatformPaymentInstructions(),
  ]);

  return {
    owner,
    packageRequests,
    planPayments,
    activeProperties,
    totalLeads,
    paymentInstructions,
  };
}

export async function getOwnerReviewsPageData() {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return null;
  }

  const reviews = await db.review.findMany({
    where: {
      property: {
        ownerId: owner.id,
      },
    },
    orderBy: {
      createdAt: "desc",
    },
    take: 50,
    select: {
      id: true,
      rating: true,
      title: true,
      comment: true,
      status: true,
      createdAt: true,
      property: {
        select: {
          title: true,
          locality: true,
          city: true,
        },
      },
    },
  });

  const averageRating =
    reviews.length > 0
      ? reviews.reduce((total, review) => total + review.rating, 0) / reviews.length
      : 0;

  return {
    owner,
    reviews,
    averageRating,
    approvedReviews: reviews.filter((review) => review.status === "APPROVED").length,
    pendingReviews: reviews.filter((review) => review.status === "PENDING").length,
  };
}

export async function getOwnerSupportPageData() {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return null;
  }

  const [openLeads, rejectedProperties, pendingDocuments, packageRequests] = await Promise.all([
    db.lead.count({
      where: {
        ownerId: owner.id,
        status: {
          in: ["NEW", "ASSIGNED", "CONTACTED"],
        },
      },
    }),
    db.property.findMany({
      where: {
        ownerId: owner.id,
        status: "REJECTED",
      },
      orderBy: {
        updatedAt: "desc",
      },
      take: 5,
      select: {
        id: true,
        title: true,
        rejectedReason: true,
        updatedAt: true,
      },
    }),
    db.ownerDocument.count({
      where: {
        ownerId: owner.id,
        status: {
          in: ["PENDING", "REJECTED"],
        },
      },
    }),
    db.ownerPackageRequest.findMany({
      where: {
        ownerId: owner.id,
        status: "PENDING",
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 3,
      select: {
        id: true,
        requestedPlan: true,
        createdAt: true,
      },
    }),
  ]);

  return {
    owner,
    openLeads,
    rejectedProperties,
    pendingDocuments,
    packageRequests,
  };
}
