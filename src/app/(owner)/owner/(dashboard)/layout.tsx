import type { ReactNode } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { requireCurrentOwnerProfile } from "@/server/auth/current-owner";

const ownerNavItems = [
  { href: "/owner/dashboard", label: "Dashboard" },
  { href: "/owner/properties", label: "Properties" },
  { href: "/owner/leads", label: "Leads" },
  { href: "/owner/packages", label: "Packages" },
  { href: "/owner/profile", label: "Profile" },
];

export default async function OwnerDashboardLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  await requireCurrentOwnerProfile();

  return (
    <DashboardShell title="Owner" navItems={ownerNavItems}>
      {children}
    </DashboardShell>
  );
}
