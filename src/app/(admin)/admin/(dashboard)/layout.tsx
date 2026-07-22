import type { ReactNode } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { adminCommandCenterNavItems } from "@/features/admin/command-center/module-definitions";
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
  { href: "/admin/owners/package-requests", label: "Plans" },
  ...priorityModuleItems.filter((item) => item.href === "/admin/modules/reports"),
  { href: "/admin/history", label: "History" },
  ...remainingModuleItems,
];

export default async function AdminDashboardLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  await requireCurrentAdminUser();

  return (
    <DashboardShell
      title="Admin"
      navItems={adminNavItems}
      logoHref="/admin/dashboard"
      logoutHref="/logout?next=/admin/login"
    >
      {children}
    </DashboardShell>
  );
}
