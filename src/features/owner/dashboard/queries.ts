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
    recentLeads,
    actionNeededProperties,
    recentProperties,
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
    recentLeads,
    actionNeededProperties,
    recentProperties: recentProperties.map((property) => ({
      ...property,
      minPriceNumber: decimalToNumber(property.minPrice),
    })),
  };
}
