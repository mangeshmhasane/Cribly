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
  const [
    users,
    ownersByPlan,
    propertiesByStatus,
    leadsByStatus,
    leadsByType,
    propertiesByCity,
    pendingProperties,
    packageRequests,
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

  return {
    stats: {
      users,
      totalOwners,
      totalProperties,
      approvedProperties,
      pendingProperties: pendingPropertiesCount,
      totalLeads,
      newLeads,
      convertedLeads,
      monthlyRevenue,
      paidOwners: ownersByPlan
        .filter((row) => row.plan !== "FREE")
        .reduce((total, row) => total + row._count._all, 0),
    },
    ownersByPlan: ownersByPlan.map((row) => ({
      plan: row.plan,
      count: row._count._all,
      monthlyValue: row._count._all * planMonthlyValue[row.plan],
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
    propertiesByCity: propertiesByCity
      .map((row) => ({
        city: row.city,
        count: row._count._all,
      }))
      .sort((a, b) => b.count - a.count),
    pendingProperties,
    packageRequests,
    recentAuditLogs,
    riskOwners: riskOwners.map((owner) => ({
      ...owner,
      ownerName: owner.businessName ?? owner.displayName ?? owner.contactName ?? "Owner",
      pendingDocuments: owner.documents.filter((document) => document.status === "PENDING").length,
      rejectedDocuments: owner.documents.filter((document) => document.status === "REJECTED").length,
    })),
  };
}
