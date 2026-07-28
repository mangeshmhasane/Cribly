import type { AccountStatus, AdminRole } from "@prisma/client";
import type { AdminPermission } from "@/server/auth/permissions";

export const adminRoleLabels: Record<AdminRole, string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Admin",
  OPERATIONS: "Operations",
  SUPPORT: "Support",
  FINANCE: "Finance",
  PROPERTY_REVIEWER: "Property Reviewer",
};

export const adminRoleDescriptions: Record<AdminRole, string> = {
  SUPER_ADMIN: "Full platform authority including roles, settings, payments, and audit-sensitive controls.",
  ADMIN: "Broad operational authority without the most sensitive platform settings by default.",
  OPERATIONS: "Owner, lead, support, and day-to-day business operations.",
  SUPPORT: "Support desk, users, leads, and customer issue handling.",
  FINANCE: "Packages, payments, revenue reports, and commercial controls.",
  PROPERTY_REVIEWER: "KYC, property moderation, verification, and listing quality controls.",
};

export const adminRoleOptions: AdminRole[] = [
  "SUPER_ADMIN",
  "ADMIN",
  "OPERATIONS",
  "SUPPORT",
  "FINANCE",
  "PROPERTY_REVIEWER",
];

export const adminStatusLabels: Record<AccountStatus, string> = {
  ACTIVE: "Active",
  INACTIVE: "Inactive",
  SUSPENDED: "Suspended",
};

export const adminPermissionLabels: Record<AdminPermission, string> = {
  "admin.dashboard.view": "Dashboard",
  "admin.users.view": "View users",
  "admin.users.manage": "Manage users",
  "admin.owners.view": "View owners",
  "admin.owners.create": "Create owners",
  "admin.owners.update": "Update owners",
  "admin.owners.verify": "Verify owners",
  "admin.owners.suspend": "Suspend owners",
  "admin.kyc.view": "View KYC",
  "admin.kyc.review": "Review KYC",
  "admin.properties.view": "View properties",
  "admin.properties.create": "Create properties",
  "admin.properties.update": "Update properties",
  "admin.properties.review": "Review properties",
  "admin.properties.feature": "Feature properties",
  "admin.properties.deactivate": "Deactivate properties",
  "admin.leads.view": "View leads",
  "admin.leads.update": "Update leads",
  "admin.leads.assign": "Assign leads",
  "admin.leads.export": "Export leads",
  "admin.leads.viewContact": "View lead contacts",
  "admin.packages.view": "View plans",
  "admin.packages.review": "Review plan requests",
  "admin.packages.manage": "Manage plans",
  "admin.revenue.view": "View revenue",
  "admin.payments.manage": "Manage payments",
  "admin.support.view": "View support",
  "admin.support.manage": "Manage support",
  "admin.reviews.manage": "Manage reviews",
  "admin.cms.manage": "Manage CMS",
  "admin.reports.view": "View reports",
  "admin.reports.export": "Export reports",
  "admin.roles.manage": "Manage roles",
  "admin.audit.view": "View audit",
  "admin.settings.manage": "Manage settings",
  "admin.platformHealth.view": "Platform health",
};
