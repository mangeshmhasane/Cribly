import type { ReactNode } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { adminCommandCenterNavItems } from "@/features/admin/command-center/module-definitions";
import { hasSomeAdminPermission, type AdminPermission } from "@/server/auth/permissions";
import { requireCurrentAdminUser } from "@/server/auth/current-admin";

const priorityModuleHrefs = ["/admin/modules/kyc", "/admin/modules/reports"];
const priorityModuleItems = adminCommandCenterNavItems.filter((item) =>
  priorityModuleHrefs.includes(item.href),
);
const remainingModuleItems = adminCommandCenterNavItems.filter(
  (item) => !priorityModuleHrefs.includes(item.href),
);

const adminNavItems = [
  { href: "/admin/dashboard", label: "Dashboard" },
  { href: "/admin/properties", label: "Properties" },
  { href: "/admin/leads", label: "Leads" },
  { href: "/admin/owners", label: "Owners" },
  ...priorityModuleItems.filter((item) => item.href === "/admin/modules/kyc"),
  { href: "/admin/payments", label: "Payments" },
  { href: "/admin/owners/package-requests", label: "Subscriptions" },
  ...priorityModuleItems.filter((item) => item.href === "/admin/modules/reports"),
  { href: "/admin/history", label: "History" },
  ...remainingModuleItems,
];

const navPermissions: Record<string, readonly AdminPermission[]> = {
  "/admin/dashboard": ["admin.dashboard.view"],
  "/admin/properties": ["admin.properties.view"],
  "/admin/leads": ["admin.leads.view"],
  "/admin/owners": ["admin.owners.view"],
  "/admin/modules/kyc": ["admin.kyc.view"],
  "/admin/payments": ["admin.payments.manage"],
  "/admin/owners/package-requests": ["admin.packages.view"],
  "/admin/modules/reports": ["admin.reports.view"],
  "/admin/history": ["admin.audit.view"],
  "/admin/modules/users": ["admin.users.view"],
  "/admin/modules/review-queue": ["admin.properties.review"],
  "/admin/modules/request-pg": ["admin.leads.view"],
  "/admin/modules/revenue": ["admin.revenue.view"],
  "/admin/modules/support": ["admin.support.view"],
  "/admin/modules/trust-safety": ["admin.properties.review", "admin.owners.suspend"],
  "/admin/modules/master-data": ["admin.settings.manage"],
  "/admin/modules/content": ["admin.cms.manage"],
  "/admin/modules/legal": ["admin.cms.manage"],
  "/admin/modules/notifications": ["admin.settings.manage"],
  "/admin/modules/roles": ["admin.roles.manage"],
  "/admin/modules/settings": ["admin.settings.manage"],
  "/admin/modules/health": ["admin.platformHealth.view"],
};

function filterAdminNavItems(role: Awaited<ReturnType<typeof requireCurrentAdminUser>>["role"]) {
  return adminNavItems.filter((item) => {
    const permissions = navPermissions[item.href];

    if (!permissions) {
      return true;
    }

    return hasSomeAdminPermission(role, permissions);
  });
}

export default async function AdminDashboardLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const admin = await requireCurrentAdminUser();

  return (
    <DashboardShell
      title="Admin"
      navItems={filterAdminNavItems(admin.role)}
      logoHref="/admin/dashboard"
      logoutHref="/logout?next=/admin/login"
    >
      {children}
    </DashboardShell>
  );
}
