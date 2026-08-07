import "server-only";
import { db } from "@/server/db";

const planMonthlyValue = {
  FREE: 0,
  STARTER: 999,
  GROWTH: 1999,
  PREMIUM: 3499,
  ENTERPRISE: 9999,
} as const;

export async function getAdminReportsData() {
  const now = new Date();
  const expiringSoonDate = new Date(now);
  expiringSoonDate.setDate(expiringSoonDate.getDate() + 15);

  const [
    users,
    ownersByPlan,
    ownerRevenueByPlan,
    ownersByBillingCycle,
    propertiesByStatus,
    leadsByStatus,
    leadsByType,
    leadsByLocality,
    propertiesByCity,
    pendingProperties,
    packageRequests,
    approvedPackageTotals,
    expiringSubscriptions,
    expiredSubscriptions,
    discountHistory,
    recentAuditLogs,
    riskOwners,
  ] = await Promise.all([
    db.user.count(),
    db.ownerProfile.groupBy({
      by: ["plan"],
      _count: {
        _all: true,
      },
    }),
    db.ownerProfile.groupBy({
      by: ["plan"],
      where: {
        plan: {
          not: "FREE",
        },
      },
      _count: {
        _all: true,
      },
      _sum: {
        planBaseAmount: true,
        planDiscountAmount: true,
        planFinalAmount: true,
      },
    }),
    db.ownerProfile.groupBy({
      by: ["billingCycle"],
      where: {
        plan: {
          not: "FREE",
        },
      },
      _count: {
        _all: true,
      },
      _sum: {
        planFinalAmount: true,
      },
    }),
    db.property.groupBy({
      by: ["status"],
      _count: {
        _all: true,
      },
    }),
    db.lead.groupBy({
      by: ["status"],
      _count: {
        _all: true,
      },
    }),
    db.lead.groupBy({
      by: ["type"],
      _count: {
        _all: true,
      },
    }),
    db.lead.groupBy({
      by: ["preferredLocality"],
      where: {
        preferredLocality: {
          not: null,
        },
      },
      _count: {
        _all: true,
      },
      orderBy: {
        _count: {
          preferredLocality: "desc",
        },
      },
      take: 8,
    }),
    db.property.groupBy({
      by: ["city"],
      _count: {
        _all: true,
      },
    }),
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
        city: true,
        locality: true,
        updatedAt: true,
        owner: {
          select: {
            businessName: true,
            displayName: true,
            contactName: true,
          },
        },
        images: {
          orderBy: {
            sortOrder: "asc",
          },
          take: 1,
          select: {
            url: true,
            altText: true,
          },
        },
      },
    }),
    db.ownerPackageRequest.findMany({
      orderBy: {
        createdAt: "desc",
      },
      take: 5,
      select: {
        id: true,
        requestedPlan: true,
        currentPlan: true,
        status: true,
        createdAt: true,
        owner: {
          select: {
            businessName: true,
            displayName: true,
            contactName: true,
          },
        },
      },
    }),
    db.ownerPlanPayment.aggregate({
      where: {
        status: "PAID",
      },
      _count: {
        _all: true,
      },
      _sum: {
        baseAmount: true,
        discountAmount: true,
        finalAmount: true,
      },
    }),
    db.ownerProfile.findMany({
      where: {
        plan: {
          not: "FREE",
        },
        planExpiresAt: {
          gte: now,
          lte: expiringSoonDate,
        },
      },
      orderBy: {
        planExpiresAt: "asc",
      },
      take: 8,
      select: {
        id: true,
        businessName: true,
        displayName: true,
        contactName: true,
        plan: true,
        planFinalAmount: true,
        planExpiresAt: true,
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
      take: 8,
      select: {
        id: true,
        businessName: true,
        displayName: true,
        contactName: true,
        plan: true,
        planFinalAmount: true,
        planExpiresAt: true,
      },
    }),
    db.ownerPlanPayment.findMany({
      where: {
        discountAmount: {
          gt: 0,
        },
      },
      orderBy: [
        {
          paidAt: "desc",
        },
        {
          createdAt: "desc",
        },
      ],
      take: 8,
      select: {
        id: true,
        plan: true,
        billingCycle: true,
        baseAmount: true,
        discountType: true,
        discountValue: true,
        discountAmount: true,
        finalAmount: true,
        adminNote: true,
        status: true,
        paidAt: true,
        createdAt: true,
        owner: {
          select: {
            id: true,
            businessName: true,
            displayName: true,
            contactName: true,
          },
        },
      },
    }),
    db.auditLog.findMany({
      orderBy: {
        createdAt: "desc",
      },
      take: 8,
      select: {
        id: true,
        action: true,
        entityType: true,
        createdAt: true,
        adminUser: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    }),
    db.ownerProfile.findMany({
      where: {
        OR: [
          {
            verificationStatus: {
              in: ["PENDING", "UNDER_REVIEW", "SUSPENDED"],
            },
          },
          {
            documents: {
              some: {
                status: {
                  in: ["PENDING", "REJECTED"],
                },
              },
            },
          },
        ],
      },
      orderBy: {
        updatedAt: "desc",
      },
      take: 5,
      select: {
        id: true,
        businessName: true,
        displayName: true,
        contactName: true,
        verificationStatus: true,
        _count: {
          select: {
            documents: true,
            properties: true,
          },
        },
        documents: {
          select: {
            status: true,
          },
        },
      },
    }),
  ]);

  const monthlyRevenue = ownersByPlan.reduce(
    (total, row) => total + row._count._all * planMonthlyValue[row.plan],
    0,
  );
  const totalOwners = ownersByPlan.reduce((total, row) => total + row._count._all, 0);
  const totalProperties = propertiesByStatus.reduce((total, row) => total + row._count._all, 0);
  const totalLeads = leadsByStatus.reduce((total, row) => total + row._count._all, 0);
  const approvedProperties =
    propertiesByStatus.find((row) => row.status === "APPROVED")?._count._all ?? 0;
  const pendingPropertiesCount =
    propertiesByStatus.find((row) => row.status === "PENDING_REVIEW")?._count._all ?? 0;
  const newLeads = leadsByStatus.find((row) => row.status === "NEW")?._count._all ?? 0;
  const convertedLeads =
    leadsByStatus.find((row) => row.status === "CONVERTED")?._count._all ?? 0;
  const visitScheduledLeads =
    leadsByStatus.find((row) => row.status === "VISIT_SCHEDULED")?._count._all ?? 0;
  const contactedLeads =
    leadsByStatus.find((row) => row.status === "CONTACTED")?._count._all ?? 0;
  const assignedLeads =
    leadsByStatus.find((row) => row.status === "ASSIGNED")?._count._all ?? 0;
  const paidOwners = ownersByPlan
    .filter((row) => row.plan !== "FREE")
    .reduce((total, row) => total + row._count._all, 0);

  return {
    stats: {
      users,
      totalOwners,
      totalProperties,
      approvedProperties,
      pendingProperties: pendingPropertiesCount,
      totalLeads,
      newLeads,
      assignedLeads,
      contactedLeads,
      visitScheduledLeads,
      convertedLeads,
      monthlyRevenue,
      approvedPackageRevenue: approvedPackageTotals._sum.finalAmount ?? 0,
      approvedPackageDiscounts: approvedPackageTotals._sum.discountAmount ?? 0,
      approvedPackageBaseValue: approvedPackageTotals._sum.baseAmount ?? 0,
      approvedPackageCount: approvedPackageTotals._count._all,
      expiringSoonCount: expiringSubscriptions.length,
      expiredSubscriptionCount: expiredSubscriptions.length,
      paidOwners,
      approvalRate:
        totalProperties > 0 ? Math.round((approvedProperties / totalProperties) * 100) : 0,
      leadConversionRate:
        totalLeads > 0 ? Math.round((convertedLeads / totalLeads) * 100) : 0,
      paidOwnerAdoptionRate:
        totalOwners > 0 ? Math.round((paidOwners / totalOwners) * 100) : 0,
      renewalRiskRate:
        paidOwners > 0
          ? Math.round(((expiringSubscriptions.length + expiredSubscriptions.length) / paidOwners) * 100)
          : 0,
    },
    ownersByPlan: ownersByPlan.map((row) => ({
      plan: row.plan,
      count: row._count._all,
      monthlyValue: row._count._all * planMonthlyValue[row.plan],
    })),
    ownerRevenueByPlan: ownerRevenueByPlan.map((row) => ({
      plan: row.plan,
      count: row._count._all,
      baseAmount: row._sum.planBaseAmount ?? 0,
      discountAmount: row._sum.planDiscountAmount ?? 0,
      finalAmount: row._sum.planFinalAmount ?? 0,
    })),
    ownersByBillingCycle: ownersByBillingCycle.map((row) => ({
      billingCycle: row.billingCycle,
      count: row._count._all,
      finalAmount: row._sum.planFinalAmount ?? 0,
    })),
    propertiesByStatus: propertiesByStatus.map((row) => ({
      status: row.status,
      count: row._count._all,
    })),
    leadsByStatus: leadsByStatus.map((row) => ({
      status: row.status,
      count: row._count._all,
    })),
    leadsByType: leadsByType.map((row) => ({
      type: row.type,
      count: row._count._all,
    })),
    leadFunnel: [
      { label: "New", status: "NEW", count: newLeads },
      { label: "Assigned", status: "ASSIGNED", count: assignedLeads },
      { label: "Contacted", status: "CONTACTED", count: contactedLeads },
      { label: "Visit scheduled", status: "VISIT_SCHEDULED", count: visitScheduledLeads },
      { label: "Converted", status: "CONVERTED", count: convertedLeads },
    ],
    leadsByLocality: leadsByLocality
      .map((row) => ({
        locality: row.preferredLocality ?? "Not specified",
        count: row._count._all,
      }))
      .sort((a, b) => b.count - a.count),
    propertiesByCity: propertiesByCity
      .map((row) => ({
        city: row.city,
        count: row._count._all,
      }))
      .sort((a, b) => b.count - a.count),
    pendingProperties,
    packageRequests,
    expiringSubscriptions: expiringSubscriptions.map((owner) => ({
      ...owner,
      ownerName: owner.businessName ?? owner.displayName ?? owner.contactName ?? "Owner",
    })),
    expiredSubscriptions: expiredSubscriptions.map((owner) => ({
      ...owner,
      ownerName: owner.businessName ?? owner.displayName ?? owner.contactName ?? "Owner",
    })),
    discountHistory: discountHistory.map((request) => ({
      ...request,
      ownerName:
        request.owner.businessName ?? request.owner.displayName ?? request.owner.contactName ?? "Owner",
    })),
    recentAuditLogs,
    riskOwners: riskOwners.map((owner) => ({
      ...owner,
      ownerName: owner.businessName ?? owner.displayName ?? owner.contactName ?? "Owner",
      pendingDocuments: owner.documents.filter((document) => document.status === "PENDING").length,
      rejectedDocuments: owner.documents.filter((document) => document.status === "REJECTED").length,
    })),
  };
}
