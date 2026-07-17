import "server-only";
import { db } from "@/server/db";
import type { AdminModuleMetricKey } from "./module-definitions";

export type AdminCommandCenterMetrics = Record<AdminModuleMetricKey, number>;

function getDaysAgo(days: number) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
}

export async function getAdminCommandCenterMetrics(): Promise<AdminCommandCenterMetrics> {
  const thirtyDaysAgo = getDaysAgo(30);

  const [
    totalUsers,
    activeUsers,
    newUsers30Days,
    requestPgLeads,
    newRequestPgLeads,
    totalOwners,
    pendingOwners,
    verifiedOwners,
    suspendedOwners,
    pendingKycDocuments,
    rejectedKycDocuments,
    totalProperties,
    pendingProperties,
    approvedProperties,
    rejectedProperties,
    verifiedProperties,
    featuredProperties,
    totalLeads,
    newLeads,
    unassignedLeads,
    visitScheduledLeads,
    pendingPackageRequests,
    approvedPackageRequests,
    paidOwners,
    auditEvents,
    activeAdmins,
    amenities,
    cityRows,
  ] = await Promise.all([
    db.user.count(),
    db.user.count({ where: { status: "ACTIVE" } }),
    db.user.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
    db.lead.count({ where: { type: "REQUEST_PG" } }),
    db.lead.count({ where: { type: "REQUEST_PG", status: "NEW" } }),
    db.ownerProfile.count(),
    db.ownerProfile.count({ where: { verificationStatus: { in: ["PENDING", "UNDER_REVIEW"] } } }),
    db.ownerProfile.count({ where: { verificationStatus: "VERIFIED" } }),
    db.ownerProfile.count({ where: { verificationStatus: "SUSPENDED" } }),
    db.ownerDocument.count({ where: { status: "PENDING" } }),
    db.ownerDocument.count({ where: { status: "REJECTED" } }),
    db.property.count(),
    db.property.count({ where: { status: "PENDING_REVIEW" } }),
    db.property.count({ where: { status: "APPROVED" } }),
    db.property.count({ where: { status: "REJECTED" } }),
    db.property.count({ where: { isVerified: true } }),
    db.property.count({ where: { isFeatured: true } }),
    db.lead.count(),
    db.lead.count({ where: { status: "NEW" } }),
    db.lead.count({ where: { assignedAdminId: null } }),
    db.lead.count({ where: { status: "VISIT_SCHEDULED" } }),
    db.ownerPackageRequest.count({ where: { status: "PENDING" } }),
    db.ownerPackageRequest.count({ where: { status: "APPROVED" } }),
    db.ownerProfile.count({ where: { plan: { not: "FREE" } } }),
    db.auditLog.count(),
    db.adminUser.count({ where: { status: "ACTIVE" } }),
    db.amenity.count(),
    db.property.groupBy({ by: ["city"] }),
  ]);

  return {
    totalUsers,
    activeUsers,
    newUsers30Days,
    requestPgLeads,
    newRequestPgLeads,
    totalOwners,
    pendingOwners,
    verifiedOwners,
    suspendedOwners,
    pendingKycDocuments,
    rejectedKycDocuments,
    totalProperties,
    pendingProperties,
    approvedProperties,
    rejectedProperties,
    verifiedProperties,
    featuredProperties,
    totalLeads,
    newLeads,
    unassignedLeads,
    visitScheduledLeads,
    pendingPackageRequests,
    approvedPackageRequests,
    paidOwners,
    auditEvents,
    activeAdmins,
    amenities,
    cities: cityRows.length,
  };
}
