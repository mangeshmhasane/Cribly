import type { ReactNode } from "react";
import {
  CalendarDays,
  CreditCard,
  Headphones,
  Home,
  Inbox,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  Star,
  WalletCards,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { requireCurrentOwnerProfile } from "@/server/auth/current-owner";

const ownerNavItems = [
  { href: "/owner/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/owner/properties", label: "My Properties", icon: Home },
  { href: "/owner/leads", label: "Leads", icon: Inbox },
  { href: "/owner/bookings", label: "Bookings / Visits", icon: CalendarDays },
  { href: "/owner/packages", label: "Subscriptions", icon: WalletCards },
  { href: "/owner/payments", label: "Payments", icon: CreditCard },
  { href: "/owner/profile", label: "Profile & KYC", icon: ShieldCheck },
  { href: "/owner/reviews", label: "Reviews", icon: Star },
  { href: "/owner/support", label: "Support", icon: Headphones },
  { href: "/owner/settings", label: "Settings", icon: Settings },
];

export default async function OwnerDashboardLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  await requireCurrentOwnerProfile();

  return (
    <DashboardShell
      title="Owner"
      navItems={ownerNavItems}
      logoHref="/owner/dashboard"
      logoutHref="/logout?next=/owner/login"
    >
      {children}
    </DashboardShell>
  );
}
