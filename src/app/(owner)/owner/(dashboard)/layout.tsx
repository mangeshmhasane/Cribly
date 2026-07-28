import type { ReactNode } from "react";
import {
  CalendarDays,
  Bell,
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
import { getOwnerUnreadNotificationCount } from "@/features/notifications/queries";
import { requireCurrentOwnerProfile } from "@/server/auth/current-owner";

function getOwnerNavItems(unreadCount: number) {
  return [
  { href: "/owner/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/owner/properties", label: "My Properties", icon: Home },
  { href: "/owner/leads", label: "Leads", icon: Inbox },
  { href: "/owner/bookings", label: "Bookings / Visits", icon: CalendarDays },
  {
    href: "/owner/notifications",
    label: unreadCount > 0 ? `Notifications (${unreadCount})` : "Notifications",
    icon: Bell,
  },
  { href: "/owner/packages", label: "Plans & Revenue", icon: WalletCards },
  { href: "/owner/payments", label: "Payments", icon: CreditCard },
  { href: "/owner/profile", label: "Profile & KYC", icon: ShieldCheck },
  { href: "/owner/reviews", label: "Reviews", icon: Star },
  { href: "/owner/support", label: "Support", icon: Headphones },
  { href: "/owner/settings", label: "Settings", icon: Settings },
  ];
}

export default async function OwnerDashboardLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const owner = await requireCurrentOwnerProfile();
  const unreadCount = await getOwnerUnreadNotificationCount(owner.id);

  return (
    <DashboardShell
      title="Owner"
      navItems={getOwnerNavItems(unreadCount)}
      logoHref="/owner/dashboard"
      logoutHref="/logout?next=/owner/login"
    >
      {children}
    </DashboardShell>
  );
}
