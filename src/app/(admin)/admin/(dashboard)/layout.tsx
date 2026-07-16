import type { ReactNode } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { requireCurrentAdminUser } from "@/server/auth/current-admin";

const adminNavItems = [
  { href: "/admin/dashboard", label: "Dashboard" },
  { href: "/admin/properties", label: "Properties" },
  { href: "/admin/leads", label: "Leads" },
  { href: "/admin/owners", label: "Owners" },
];

export default async function AdminDashboardLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  await requireCurrentAdminUser();

  return (
    <DashboardShell title="Admin" navItems={adminNavItems}>
      {children}
    </DashboardShell>
  );
}
