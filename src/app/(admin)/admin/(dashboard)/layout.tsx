import type { ReactNode } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { adminCommandCenterNavItems } from "@/features/admin/command-center/module-definitions";
import { requireCurrentAdminUser } from "@/server/auth/current-admin";

const adminNavItems = [
  { href: "/admin/dashboard", label: "Dashboard" },
  { href: "/admin/properties", label: "Properties" },
  { href: "/admin/leads", label: "Leads" },
  { href: "/admin/owners", label: "Owners" },
  { href: "/admin/owners/package-requests", label: "Packages" },
  { href: "/admin/payments", label: "Payments" },
  { href: "/admin/history", label: "History" },
  ...adminCommandCenterNavItems,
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
