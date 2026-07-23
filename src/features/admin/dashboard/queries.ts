import "server-only";
import { db } from "@/server/db";
import { getCurrentAdminUser } from "@/server/auth/current-admin";
import { getOwnerBillingNotifications } from "@/features/owner/packages/package-plans";

export type AdminDashboardData = NonNullable<Awaited<ReturnType<typeof getAdminDashboardData>>>;

function getStartOfToday() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

export async function getAdminDashboardData() {
  const admin = await getCurrentAdminUser();

  if (!admin) {
    return null;
  }

  const startOfToday = getStartOfToday();
  const now = new Date();
  const expiryWindowEnd = new Date(now);
  expiryWindowEnd.setDate(expiryWindowEnd.getDate() + 15);

  const [
    totalProperties,
    pendingProperties,
    approvedProperties,
    rejectedProperties,
    totalLeads,
    newLeads,
    unassignedLeads,
    todayLeads,
    totalOwners,
    pendingOwners,
    verifiedOwners,
    suspendedOwners,
    pendingReviewProperties,
    recentLeads,
    recentOwners,
    pendingPlanPayments,
    pendingPlanPaymentAggregate,
    expiringPaidOwners,
    expiredPaidOwners,
    freeOwners,
    starterOwners,
    billingFollowUpOwners,
  ] = await Promise.all([
    db.property.count(),
    db.property.count({ where: { status: "PENDING_REVIEW" } }),
    db.property.count({ where: { status: "APPROVED" } }),
    db.property.count({ where: { status: "REJECTED" } }),
    db.lead.count(),
    db.lead.count({ where: { status: "NEW" } }),
    db.lead.count({ where: { assignedAdminId: null } }),
    db.lead.count({ where: { createdAt: { gte: startOfToday } } }),
    db.ownerProfile.count(),
    db.ownerProfile.count({ where: { verificationStatus: { in: ["PENDING", "UNDER_REVIEW"] } } }),
    db.ownerProfile.count({ where: { verificationStatus: "VERIFIED" } }),
    db.ownerProfile.count({ where: { verificationStatus: "SUSPENDED" } }),
    db.property.findMany({
      where: {
        status: "PENDING_REVIEW",
      },
      orderBy: {
        updatedAt: "desc",
      },
      take: 5,
      select: {
        id: true,
        title: true,
        locality: true,
        city: true,
        updatedAt: true,
        owner: {
          select: {
            displayName: true,
            businessName: true,
            contactName: true,
          },
        },
      },
    }),
    db.lead.findMany({
      orderBy: {
        createdAt: "desc",
      },
      take: 6,
      select: {
        id: true,
        name: true,
        phone: true,
        status: true,
        type: true,
        createdAt: true,
        owner: {
          select: {
            displayName: true,
            businessName: true,
          },
        },
        property: {
          select: {
            title: true,
            locality: true,
          },
        },
      },
    }),
    db.ownerProfile.findMany({
      orderBy: {
        updatedAt: "desc",
      },
      take: 5,
      select: {
        id: true,
        displayName: true,
        businessName: true,
        contactName: true,
        contactPhone: true,
        verificationStatus: true,
        updatedAt: true,
        _count: {
          select: {
            properties: true,
            leads: true,
          },
        },
      },
    }),
    db.ownerPlanPayment.count({ where: { status: "PENDING" } }),
    db.ownerPlanPayment.aggregate({
      where: { status: "PENDING" },
      _sum: {
        finalAmount: true,
      },
    }),
    db.ownerProfile.count({
      where: {
        plan: {
          not: "FREE",
        },
        planExpiresAt: {
          gte: now,
          lte: expiryWindowEnd,
        },
      },
    }),
    db.ownerProfile.count({
      where: {
        plan: {
          not: "FREE",
        },
        planExpiresAt: {
          lt: now,
        },
      },
    }),
    db.ownerProfile.count({ where: { plan: "FREE" } }),
    db.ownerProfile.count({ where: { plan: "STARTER" } }),
    db.ownerProfile.findMany({
      where: {
        OR: [
          {
            planPayments: {
              some: {
                status: "PENDING",
              },
            },
          },
          {
            plan: {
              not: "FREE",
            },
            planExpiresAt: {
              lte: expiryWindowEnd,
            },
          },
          {
            plan: {
              in: ["FREE", "STARTER"],
            },
          },
        ],
      },
      orderBy: {
        updatedAt: "desc",
      },
      take: 10,
      select: {
        id: true,
        displayName: true,
        businessName: true,
        contactName: true,
        contactPhone: true,
        contactEmail: true,
        plan: true,
        planExpiresAt: true,
        updatedAt: true,
        planPayments: {
          where: {
            status: "PENDING",
          },
          orderBy: {
            createdAt: "desc",
          },
          take: 3,
          select: {
            id: true,
            finalAmount: true,
          },
        },
      },
    }),
  ]);
  const billingNotificationOwners = billingFollowUpOwners.map((owner) => {
    const pendingPaymentAmount = owner.planPayments.reduce(
      (total, payment) => total + payment.finalAmount,
      0,
    );
    const notifications = getOwnerBillingNotifications({
      plan: owner.plan,
      planExpiresAt: owner.planExpiresAt,
      pendingPaymentCount: owner.planPayments.length,
      pendingPaymentAmount,
    });

    return {
      ...owner,
      ownerName: getOwnerName(owner),
      pendingPaymentAmount,
      notifications,
      topNotification: notifications[0] ?? null,
    };
  }).filter((owner) => owner.notifications.length > 0);

  return {
    admin,
    stats: {
      totalProperties,
      pendingProperties,
      approvedProperties,
      rejectedProperties,
      totalLeads,
      newLeads,
      unassignedLeads,
      todayLeads,
      totalOwners,
      pendingOwners,
      verifiedOwners,
      suspendedOwners,
      pendingPlanPayments,
      pendingPlanPaymentAmount: pendingPlanPaymentAggregate._sum.finalAmount ?? 0,
      expiringPaidOwners,
      expiredPaidOwners,
      freeOwners,
      starterOwners,
    },
    pendingReviewProperties,
    recentLeads,
    recentOwners,
    billingNotificationOwners,
  };
}

function getOwnerName(owner: {
  displayName: string | null;
  businessName: string | null;
  contactName?: string | null;
}) {
  return owner.businessName ?? owner.displayName ?? owner.contactName ?? "Owner";
}
