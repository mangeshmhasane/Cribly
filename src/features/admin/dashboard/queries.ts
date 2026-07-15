import "server-only";
import { db } from "@/server/db";
import { getCurrentAdminUser } from "@/server/auth/current-admin";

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
  ]);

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
    },
    pendingReviewProperties,
    recentLeads,
    recentOwners,
  };
}
