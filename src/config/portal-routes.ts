export type PortalArea = "admin" | "owner";

export type PortalRouteStatus = "live" | "partial" | "planned";

export type PortalRoute = {
  area: PortalArea;
  href: string;
  label: string;
  description: string;
  status: PortalRouteStatus;
  stage: 1 | 2 | 3 | 4;
};

export const adminPortalRoutes: PortalRoute[] = [
  {
    area: "admin",
    href: "/admin/dashboard",
    label: "Dashboard",
    description: "Command-center overview for users, owners, properties, revenue, and platform health.",
    status: "partial",
    stage: 2,
  },
  {
    area: "admin",
    href: "/admin/users",
    label: "Users",
    description: "Manage seeker accounts, mobile verification, account status, and activity.",
    status: "planned",
    stage: 4,
  },
  {
    area: "admin",
    href: "/admin/owners",
    label: "PG Owners",
    description: "Search, review, create, verify, suspend, and support owner accounts.",
    status: "partial",
    stage: 2,
  },
  {
    area: "admin",
    href: "/admin/modules/kyc",
    label: "Verification Queue",
    description: "Review KYC, documents, risk signals, and owner approval workflows.",
    status: "planned",
    stage: 2,
  },
  {
    area: "admin",
    href: "/admin/properties",
    label: "Properties",
    description: "Review, approve, reject, feature, deactivate, and audit PG listings.",
    status: "partial",
    stage: 2,
  },
  {
    area: "admin",
    href: "/admin/modules/rooms-beds",
    label: "Rooms & Beds",
    description: "Monitor room inventory, availability, rent ranges, and capacity signals.",
    status: "planned",
    stage: 4,
  },
  {
    area: "admin",
    href: "/admin/leads",
    label: "Leads",
    description: "Track, assign, update, and audit all seeker and callback leads.",
    status: "partial",
    stage: 2,
  },
  {
    area: "admin",
    href: "/admin/owners/package-requests",
    label: "Plans & Subscriptions",
    description: "Approve package changes and manage owner plan entitlements.",
    status: "partial",
    stage: 2,
  },
  {
    area: "admin",
    href: "/admin/history",
    label: "Audit Logs",
    description: "Review admin, owner, user, and system activity history.",
    status: "live",
    stage: 2,
  },
];

export const ownerPortalRoutes: PortalRoute[] = [
  {
    area: "owner",
    href: "/owner/dashboard",
    label: "Dashboard",
    description: "Owner business overview with properties, leads, visits, package usage, and quick actions.",
    status: "partial",
    stage: 3,
  },
  {
    area: "owner",
    href: "/owner/properties",
    label: "My Properties",
    description: "Create, edit, submit, monitor, and update property listings.",
    status: "partial",
    stage: 3,
  },
  {
    area: "owner",
    href: "/owner/leads",
    label: "Leads",
    description: "View leads, update statuses, add notes, and track follow-ups.",
    status: "partial",
    stage: 3,
  },
  {
    area: "owner",
    href: "/owner/tenants",
    label: "Tenants",
    description: "Manage tenant details, room assignment, rent cycles, payment status, and move-out workflow.",
    status: "partial",
    stage: 3,
  },
  {
    area: "owner",
    href: "/owner/packages",
    label: "Subscriptions",
    description: "Review current plan, limits, package requests, and upgrade options.",
    status: "partial",
    stage: 3,
  },
  {
    area: "owner",
    href: "/owner/profile",
    label: "Profile & KYC",
    description: "Manage business profile, KYC documents, verification status, and support requests.",
    status: "partial",
    stage: 3,
  },
];

export const portalRoutes = [...adminPortalRoutes, ...ownerPortalRoutes] as const;
