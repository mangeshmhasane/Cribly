import "server-only";
import { db } from "@/server/db";

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export type AdminPaymentOperationsData = Awaited<ReturnType<typeof getAdminPaymentOperationsData>>;

export async function getAdminPaymentOperationsData() {
  const now = new Date();
  const renewalWindowEnd = addDays(now, 15);

  const [
    payments,
    totalPayments,
    pendingPayments,
    paidPayments,
    failedPayments,
    paidAggregate,
    pendingAggregate,
    discountAggregate,
    planRevenue,
    expiringOwners,
    expiredOwners,
  ] = await Promise.all([
    db.ownerPlanPayment.findMany({
      orderBy: {
        createdAt: "desc",
      },
      take: 80,
      select: {
        id: true,
        receiptNumber: true,
        plan: true,
        billingCycle: true,
        baseAmount: true,
        discountType: true,
        discountValue: true,
        discountAmount: true,
        finalAmount: true,
        status: true,
        provider: true,
        adminNote: true,
        paidAt: true,
        expiresAt: true,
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
            planExpiresAt: true,
            verificationStatus: true,
            _count: {
              select: {
                properties: true,
                leads: true,
              },
            },
          },
        },
        packageRequest: {
          select: {
            id: true,
            status: true,
            message: true,
            createdAt: true,
          },
        },
        markedBy: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    }),
    db.ownerPlanPayment.count(),
    db.ownerPlanPayment.count({
      where: {
        status: "PENDING",
      },
    }),
    db.ownerPlanPayment.count({
      where: {
        status: "PAID",
      },
    }),
    db.ownerPlanPayment.count({
      where: {
        status: {
          in: ["FAILED", "CANCELLED", "EXPIRED"],
        },
      },
    }),
    db.ownerPlanPayment.aggregate({
      where: {
        status: "PAID",
      },
      _sum: {
        finalAmount: true,
      },
    }),
    db.ownerPlanPayment.aggregate({
      where: {
        status: "PENDING",
      },
      _sum: {
        finalAmount: true,
      },
    }),
    db.ownerPlanPayment.aggregate({
      where: {
        status: "PAID",
      },
      _sum: {
        discountAmount: true,
      },
    }),
    db.ownerPlanPayment.groupBy({
      by: ["plan"],
      where: {
        status: "PAID",
      },
      _count: {
        id: true,
      },
      _sum: {
        finalAmount: true,
        discountAmount: true,
      },
      orderBy: {
        _sum: {
          finalAmount: "desc",
        },
      },
    }),
    db.ownerProfile.findMany({
      where: {
        plan: {
          not: "FREE",
        },
        planExpiresAt: {
          gte: now,
          lte: renewalWindowEnd,
        },
      },
      orderBy: {
        planExpiresAt: "asc",
      },
      take: 12,
      select: {
        id: true,
        businessName: true,
        displayName: true,
        contactName: true,
        contactPhone: true,
        contactEmail: true,
        plan: true,
        billingCycle: true,
        planFinalAmount: true,
        planExpiresAt: true,
        _count: {
          select: {
            properties: true,
            leads: true,
          },
        },
      },
    }),
    db.ownerProfile.findMany({
      where: {
        plan: {
          not: "FREE",
        },
        planExpiresAt: {
          lt: now,
        },
      },
      orderBy: {
        planExpiresAt: "asc",
      },
      take: 12,
      select: {
        id: true,
        businessName: true,
        displayName: true,
        contactName: true,
        contactPhone: true,
        contactEmail: true,
        plan: true,
        billingCycle: true,
        planFinalAmount: true,
        planExpiresAt: true,
        _count: {
          select: {
            properties: true,
            leads: true,
          },
        },
      },
    }),
  ]);

  return {
    stats: {
      totalPayments,
      pendingPayments,
      paidPayments,
      failedPayments,
      paidAmount: paidAggregate._sum.finalAmount ?? 0,
      pendingAmount: pendingAggregate._sum.finalAmount ?? 0,
      discountAmount: discountAggregate._sum.discountAmount ?? 0,
      expiringOwners: expiringOwners.length,
      expiredOwners: expiredOwners.length,
    },
    payments: payments.map((payment) => ({
      ...payment,
      ownerName:
        payment.owner.businessName ??
        payment.owner.displayName ??
        payment.owner.contactName ??
        "Owner",
    })),
    planRevenue: planRevenue.map((plan) => ({
      plan: plan.plan,
      count: plan._count.id,
      amount: plan._sum.finalAmount ?? 0,
      discountAmount: plan._sum.discountAmount ?? 0,
    })),
    expiringOwners: expiringOwners.map((owner) => ({
      ...owner,
      ownerName: owner.businessName ?? owner.displayName ?? owner.contactName ?? "Owner",
    })),
    expiredOwners: expiredOwners.map((owner) => ({
      ...owner,
      ownerName: owner.businessName ?? owner.displayName ?? owner.contactName ?? "Owner",
    })),
  };
}
