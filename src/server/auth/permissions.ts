import type { AdminRole, OwnerPlan } from "@prisma/client";

export const adminPermissionKeys = [
  "admin.dashboard.view",
  "admin.users.view",
  "admin.users.manage",
  "admin.owners.view",
  "admin.owners.create",
  "admin.owners.update",
  "admin.owners.verify",
  "admin.owners.suspend",
  "admin.kyc.view",
  "admin.kyc.review",
  "admin.properties.view",
  "admin.properties.create",
  "admin.properties.update",
  "admin.properties.review",
  "admin.properties.feature",
  "admin.properties.deactivate",
  "admin.leads.view",
  "admin.leads.update",
  "admin.leads.assign",
  "admin.leads.export",
  "admin.leads.viewContact",
  "admin.packages.view",
  "admin.packages.review",
  "admin.packages.manage",
  "admin.revenue.view",
  "admin.payments.manage",
  "admin.support.view",
  "admin.support.manage",
  "admin.reviews.manage",
  "admin.cms.manage",
  "admin.reports.view",
  "admin.reports.export",
  "admin.roles.manage",
  "admin.audit.view",
  "admin.settings.manage",
  "admin.platformHealth.view",
] as const;

export type AdminPermission = (typeof adminPermissionKeys)[number];

const standardAdminPermissions = adminPermissionKeys.filter(
  (permission) =>
    ![
      "admin.users.manage",
      "admin.payments.manage",
      "admin.cms.manage",
      "admin.roles.manage",
      "admin.settings.manage",
    ].includes(permission),
);

const operationsPermissions = [
  "admin.dashboard.view",
  "admin.users.view",
  "admin.owners.view",
  "admin.owners.create",
  "admin.owners.update",
  "admin.kyc.view",
  "admin.properties.view",
  "admin.properties.create",
  "admin.properties.update",
  "admin.leads.view",
  "admin.leads.update",
  "admin.leads.assign",
  "admin.leads.viewContact",
  "admin.packages.view",
  "admin.support.view",
  "admin.support.manage",
  "admin.reports.view",
  "admin.audit.view",
] as const satisfies readonly AdminPermission[];

const supportPermissions = [
  "admin.dashboard.view",
  "admin.users.view",
  "admin.owners.view",
  "admin.properties.view",
  "admin.leads.view",
  "admin.leads.update",
  "admin.leads.viewContact",
  "admin.support.view",
  "admin.support.manage",
  "admin.audit.view",
] as const satisfies readonly AdminPermission[];

const financePermissions = [
  "admin.dashboard.view",
  "admin.owners.view",
  "admin.packages.view",
  "admin.packages.review",
  "admin.packages.manage",
  "admin.revenue.view",
  "admin.payments.manage",
  "admin.reports.view",
  "admin.reports.export",
  "admin.audit.view",
] as const satisfies readonly AdminPermission[];

const propertyReviewerPermissions = [
  "admin.dashboard.view",
  "admin.owners.view",
  "admin.owners.verify",
  "admin.kyc.view",
  "admin.kyc.review",
  "admin.properties.view",
  "admin.properties.update",
  "admin.properties.review",
  "admin.properties.feature",
  "admin.properties.deactivate",
  "admin.leads.view",
  "admin.support.view",
  "admin.audit.view",
] as const satisfies readonly AdminPermission[];

export const adminRolePermissions: Record<AdminRole, readonly AdminPermission[]> = {
  ADMIN: standardAdminPermissions,
  SUPER_ADMIN: adminPermissionKeys,
  OPERATIONS: operationsPermissions,
  SUPPORT: supportPermissions,
  FINANCE: financePermissions,
  PROPERTY_REVIEWER: propertyReviewerPermissions,
};

export function hasAdminPermission(
  role: AdminRole | null | undefined,
  permission: AdminPermission,
) {
  if (!role) {
    return false;
  }

  return adminRolePermissions[role]?.includes(permission) ?? false;
}

export function hasEveryAdminPermission(
  role: AdminRole | null | undefined,
  permissions: readonly AdminPermission[],
) {
  return permissions.every((permission) => hasAdminPermission(role, permission));
}

export function hasSomeAdminPermission(
  role: AdminRole | null | undefined,
  permissions: readonly AdminPermission[],
) {
  return permissions.some((permission) => hasAdminPermission(role, permission));
}

export type OwnerPackageAccess = {
  propertyLimit: number;
  monthlyLeadLimit: number;
  whatsappLeadAccess: boolean;
  leadExportAccess: boolean;
  advancedAnalytics: boolean;
  featuredListingAccess: boolean;
};

export const ownerPlanAccess: Record<OwnerPlan, OwnerPackageAccess> = {
  FREE: {
    propertyLimit: 1,
    monthlyLeadLimit: 25,
    whatsappLeadAccess: false,
    leadExportAccess: false,
    advancedAnalytics: false,
    featuredListingAccess: false,
  },
  STARTER: {
    propertyLimit: 1,
    monthlyLeadLimit: 50,
    whatsappLeadAccess: false,
    leadExportAccess: false,
    advancedAnalytics: false,
    featuredListingAccess: false,
  },
  GROWTH: {
    propertyLimit: 1,
    monthlyLeadLimit: 150,
    whatsappLeadAccess: true,
    leadExportAccess: true,
    advancedAnalytics: true,
    featuredListingAccess: true,
  },
  PREMIUM: {
    propertyLimit: 2,
    monthlyLeadLimit: 500,
    whatsappLeadAccess: true,
    leadExportAccess: true,
    advancedAnalytics: true,
    featuredListingAccess: true,
  },
  ENTERPRISE: {
    propertyLimit: 5,
    monthlyLeadLimit: 1000,
    whatsappLeadAccess: true,
    leadExportAccess: true,
    advancedAnalytics: true,
    featuredListingAccess: true,
  },
};

export function getOwnerPlanAccess(plan: OwnerPlan | null | undefined) {
  return ownerPlanAccess[plan ?? "FREE"];
}

export function canOwnerCreateProperty(args: {
  plan: OwnerPlan | null | undefined;
  currentPropertyCount: number;
  explicitPropertyLimit?: number | null;
}) {
  const planAccess = getOwnerPlanAccess(args.plan);
  const limit = args.explicitPropertyLimit ?? planAccess.propertyLimit;

  return args.currentPropertyCount < limit;
}
