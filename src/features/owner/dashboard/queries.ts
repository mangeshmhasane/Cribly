import "server-only";
import { db } from "@/server/db";
import { getCurrentOwnerProfile } from "@/server/auth/current-owner";

export type OwnerDashboardData = NonNullable<Awaited<ReturnType<typeof getOwnerDashboardData>>>;

type DecimalLike = {
  toNumber?: () => number;
  toString: () => string;
};

function decimalToNumber(value: DecimalLike | number | string | null | undefined) {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value === "number") {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  if (typeof value.toNumber === "function") {
    return value.toNumber();
  }

  const parsed = Number(value.toString());
  return Number.isFinite(parsed) ? parsed : null;
}

export async function getOwnerDashboardData() {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return null;
  }

  const [
    totalProperties,
    approvedProperties,
    pendingProperties,
    draftProperties,
    rejectedProperties,
    totalLeads,
    newLeads,
    contactedLeads,
    visitScheduledLeads,
    leadStatusCounts,
    leadTypeCounts,
    propertyLeadStatusCounts,
    leadPivotProperties,
    recentLeads,
    actionNeededProperties,
    recentProperties,
    pendingPlanPayments,
  ] = await Promise.all([
    db.property.count({ where: { ownerId: owner.id } }),
    db.property.count({ where: { ownerId: owner.id, status: "APPROVED" } }),
    db.property.count({ where: { ownerId: owner.id, status: "PENDING_REVIEW" } }),
    db.property.count({ where: { ownerId: owner.id, status: "DRAFT" } }),
    db.property.count({ where: { ownerId: owner.id, status: "REJECTED" } }),
    db.lead.count({ where: { ownerId: owner.id } }),
    db.lead.count({ where: { ownerId: owner.id, status: "NEW" } }),
    db.lead.count({ where: { ownerId: owner.id, status: "CONTACTED" } }),
    db.lead.count({ where: { ownerId: owner.id, status: "VISIT_SCHEDULED" } }),
    db.lead.groupBy({
      by: ["status"],
      where: {
        ownerId: owner.id,
      },
      _count: {
        _all: true,
      },
    }),
    db.lead.groupBy({
      by: ["type"],
      where: {
        ownerId: owner.id,
      },
      _count: {
        _all: true,
      },
    }),
    db.lead.groupBy({
      by: ["propertyId", "status"],
      where: {
        ownerId: owner.id,
        propertyId: {
          not: null,
        },
      },
      _count: {
        _all: true,
      },
    }),
    db.property.findMany({
      where: {
        ownerId: owner.id,
      },
      orderBy: {
        updatedAt: "desc",
      },
      take: 8,
      select: {
        id: true,
        title: true,
        locality: true,
        status: true,
      },
    }),
    db.lead.findMany({
      where: {
        ownerId: owner.id,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 5,
      select: {
        id: true,
        name: true,
        phone: true,
        status: true,
        type: true,
        createdAt: true,
        property: {
          select: {
            title: true,
            locality: true,
          },
        },
      },
    }),
    db.property.findMany({
      where: {
        ownerId: owner.id,
        status: {
          in: ["REJECTED", "DRAFT"],
        },
      },
      orderBy: {
        updatedAt: "desc",
      },
      take: 4,
      select: {
        id: true,
        title: true,
        locality: true,
        city: true,
        status: true,
        rejectedReason: true,
        updatedAt: true,
      },
    }),
    db.property.findMany({
      where: {
        ownerId: owner.id,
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
        status: true,
        minPrice: true,
        availableBeds: true,
        updatedAt: true,
      },
    }),
    db.ownerPlanPayment.findMany({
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
        plan: true,
        billingCycle: true,
        finalAmount: true,
        receiptNumber: true,
        manualPaymentMethod: true,
        paymentReference: true,
        paymentSubmittedAt: true,
        createdAt: true,
      },
    }),
  ]);

  return {
    owner,
    stats: {
      totalProperties,
      approvedProperties,
      pendingProperties,
      draftProperties,
      rejectedProperties,
      totalLeads,
      newLeads,
      contactedLeads,
      visitScheduledLeads,
    },
    leadStatusCounts: leadStatusCounts.map((row) => ({
      status: row.status,
      count: row._count._all,
    })),
    leadTypeCounts: leadTypeCounts.map((row) => ({
      type: row.type,
      count: row._count._all,
    })),
    propertyLeadPivot: leadPivotProperties.map((property) => ({
      ...property,
      statusCounts: propertyLeadStatusCounts
        .filter((row) => row.propertyId === property.id)
        .map((row) => ({
          status: row.status,
          count: row._count._all,
        })),
    })),
    recentLeads,
    actionNeededProperties,
    recentProperties: recentProperties.map((property) => ({
      ...property,
      minPriceNumber: decimalToNumber(property.minPrice),
    })),
    pendingPlanPayments,
  };
}
