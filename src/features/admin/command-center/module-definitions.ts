export type AdminModuleMetricKey =
  | "totalUsers"
  | "activeUsers"
  | "newUsers30Days"
  | "requestPgLeads"
  | "newRequestPgLeads"
  | "totalOwners"
  | "pendingOwners"
  | "verifiedOwners"
  | "suspendedOwners"
  | "pendingKycDocuments"
  | "rejectedKycDocuments"
  | "totalProperties"
  | "pendingProperties"
  | "approvedProperties"
  | "rejectedProperties"
  | "verifiedProperties"
  | "featuredProperties"
  | "totalLeads"
  | "newLeads"
  | "unassignedLeads"
  | "visitScheduledLeads"
  | "pendingPackageRequests"
  | "approvedPackageRequests"
  | "paidOwners"
  | "auditEvents"
  | "activeAdmins"
  | "amenities"
  | "cities";

type AdminModuleMetric = {
  key: AdminModuleMetricKey;
  label: string;
  helper: string;
};

export type AdminModuleDefinition = {
  slug: string;
  title: string;
  navLabel: string;
  eyebrow: string;
  description: string;
  mvpStatus: "Live" | "Partial" | "Planned";
  metrics: AdminModuleMetric[];
  controls: string[];
  queues: string[];
  nextSteps: string[];
  relatedLinks: Array<{
    href: string;
    label: string;
  }>;
};

export const adminModuleDefinitions: AdminModuleDefinition[] = [
  {
    slug: "users",
    title: "User Management",
    navLabel: "Users",
    eyebrow: "People operations",
    description:
      "Search users, review PG requests, protect contact data, and support seeker account operations.",
    mvpStatus: "Partial",
    metrics: [
      { key: "totalUsers", label: "Total users", helper: "All seeker and owner login accounts" },
      { key: "activeUsers", label: "Active users", helper: "Accounts currently active" },
      { key: "newUsers30Days", label: "New users", helper: "Created in last 30 days" },
      { key: "requestPgLeads", label: "Request PG leads", helper: "Help requests from seekers" },
    ],
    controls: [
      "Search users by name, phone, or email",
      "View submitted requests and property enquiries",
      "Mask sensitive contact details unless role permits access",
      "Suspend or reactivate accounts with audit reason",
    ],
    queues: [
      "New Request PG submissions",
      "Repeated invalid phone numbers",
      "Users with unresolved support requests",
    ],
    nextSteps: [
      "Add dedicated user detail page",
      "Add consent and contact-access audit records",
      "Add block/unblock action with reason",
    ],
    relatedLinks: [{ href: "/admin/leads?type=REQUEST_PG", label: "Open Request PG leads" }],
  },
  {
    slug: "kyc",
    title: "KYC and Owner Verification",
    navLabel: "KYC",
    eyebrow: "Trust operations",
    description:
      "Review owner documents, request corrections, approve verified owners, and protect document access.",
    mvpStatus: "Partial",
    metrics: [
      { key: "pendingKycDocuments", label: "Pending KYC docs", helper: "Documents awaiting review" },
      { key: "rejectedKycDocuments", label: "Rejected docs", helper: "Documents needing correction" },
      { key: "pendingOwners", label: "Pending owners", helper: "Owner verification still open" },
      { key: "verifiedOwners", label: "Verified owners", helper: "Owners approved by admin" },
    ],
    controls: [
      "Approve or reject uploaded owner documents",
      "Record rejection reason",
      "Verify, suspend, or reactivate owners",
      "Log every KYC and verification decision",
    ],
    queues: [
      "Documents pending review",
      "Owners under review",
      "Rejected documents waiting for resubmission",
    ],
    nextSteps: [
      "Add dedicated KYC queue page with status tabs",
      "Add document access audit event",
      "Add expiry/resubmission rules",
    ],
    relatedLinks: [{ href: "/admin/owners", label: "Open owners" }],
  },
  {
    slug: "review-queue",
    title: "Property Review Queue",
    navLabel: "Review Queue",
    eyebrow: "Listing quality",
    description:
      "Moderate submitted listings using a checklist, timeline, and standard approve/reject controls.",
    mvpStatus: "Live",
    metrics: [
      { key: "pendingProperties", label: "Pending review", helper: "Listings waiting for admin" },
      { key: "approvedProperties", label: "Approved", helper: "Public approved inventory" },
      { key: "rejectedProperties", label: "Rejected", helper: "Listings rejected by admin" },
      { key: "verifiedProperties", label: "Verified PGs", helper: "Trust badge listings" },
    ],
    controls: [
      "Review property checklist",
      "Approve, reject, or request changes",
      "Mark verified separately from featured",
      "View approval/rejection timeline",
    ],
    queues: [
      "New submitted listings",
      "Resubmitted listings",
      "Listings with poor photo count",
      "Listings from unverified owners",
    ],
    nextSteps: [
      "Add duplicate property detection",
      "Add standard rejection reason templates",
      "Add bulk moderation actions",
    ],
    relatedLinks: [{ href: "/admin/properties?status=PENDING_REVIEW", label: "Open pending properties" }],
  },
  {
    slug: "request-pg",
    title: "Request PG Management",
    navLabel: "Request PG",
    eyebrow: "Seeker assistance",
    description:
      "Track users who ask CRIBLY for help finding a PG and coordinate matching/follow-up.",
    mvpStatus: "Partial",
    metrics: [
      { key: "requestPgLeads", label: "Total requests", helper: "All Request PG lead records" },
      { key: "newRequestPgLeads", label: "New requests", helper: "Unprocessed Request PG leads" },
      { key: "unassignedLeads", label: "Unassigned leads", helper: "Need admin ownership" },
      { key: "visitScheduledLeads", label: "Visits scheduled", helper: "Leads moved to visit stage" },
    ],
    controls: [
      "Assign request to admin",
      "Record suggested properties",
      "Track follow-up notes",
      "Close as converted, lost, invalid, or duplicate",
    ],
    queues: [
      "New unassigned PG requests",
      "Follow-ups due",
      "High-budget requests",
    ],
    nextSteps: [
      "Add suggested-properties relation",
      "Add follow-up date/reminder",
      "Add Request PG dedicated detail screen",
    ],
    relatedLinks: [{ href: "/admin/leads?type=REQUEST_PG", label: "Open Request PG leads" }],
  },
  {
    slug: "revenue",
    title: "Revenue Management",
    navLabel: "Revenue",
    eyebrow: "Owner monetisation",
    description:
      "Monitor package adoption, paid owner access, package requests, and future payment controls.",
    mvpStatus: "Partial",
    metrics: [
      { key: "paidOwners", label: "Paid-package owners", helper: "Owners not on Free plan" },
      { key: "pendingPackageRequests", label: "Pending requests", helper: "Upgrade requests awaiting admin" },
      { key: "approvedPackageRequests", label: "Approved requests", helper: "Package requests approved" },
      { key: "featuredProperties", label: "Featured properties", helper: "Promoted listings" },
    ],
    controls: [
      "Approve or reject package requests",
      "Set property limit and lead rights",
      "Enable WhatsApp lead access",
      "Enable lead export by package",
    ],
    queues: [
      "Pending package upgrades",
      "Owners nearing listing limits",
      "Featured-listing requests",
    ],
    nextSteps: [
      "Add payment ledger and invoices",
      "Add package versioning",
      "Add expiry, renewal, grace period and reminders",
    ],
    relatedLinks: [{ href: "/admin/owners/package-requests", label: "Open package requests" }],
  },
  {
    slug: "support",
    title: "Complaints and Support",
    navLabel: "Support",
    eyebrow: "Resolution desk",
    description:
      "Handle user complaints, owner complaints, listing disputes, package issues, and safety concerns.",
    mvpStatus: "Planned",
    metrics: [
      { key: "newLeads", label: "New seeker contacts", helper: "Current support proxy until tickets exist" },
      { key: "rejectedProperties", label: "Rejected listings", helper: "Potential owner disputes" },
      { key: "suspendedOwners", label: "Suspended owners", helper: "Potential policy issues" },
      { key: "auditEvents", label: "Recent admin activity", helper: "Operational traceability" },
    ],
    controls: [
      "Create complaint categories and priorities",
      "Assign support owner",
      "Record internal and external replies",
      "Escalate safety complaints",
    ],
    queues: [
      "Open complaints",
      "High-priority safety issues",
      "Package disputes",
    ],
    nextSteps: [
      "Add SupportTicket and SupportMessage schema",
      "Add SLA and priority workflow",
      "Add complaint evidence uploads",
    ],
    relatedLinks: [{ href: "/admin/history", label: "Open audit history" }],
  },
  {
    slug: "trust-safety",
    title: "Trust, Safety and Fraud",
    navLabel: "Trust",
    eyebrow: "Risk controls",
    description:
      "Identify suspicious owners, fake listings, duplicate properties, misleading prices, and lead abuse.",
    mvpStatus: "Partial",
    metrics: [
      { key: "suspendedOwners", label: "Suspended owners", helper: "Owners blocked from normal access" },
      { key: "rejectedProperties", label: "Rejected listings", helper: "Listings not approved" },
      { key: "verifiedProperties", label: "Verified PGs", helper: "Listings with trust badge" },
      { key: "auditEvents", label: "Audit events", helper: "Sensitive actions recorded" },
    ],
    controls: [
      "Suspend owners",
      "Reject or request property changes",
      "Remove verified/featured flags",
      "Audit sensitive actions",
    ],
    queues: [
      "Rejected owners/properties",
      "Listings with missing contact/address",
      "Repeated lead reassignment",
    ],
    nextSteps: [
      "Add risk flags and duplicate detection",
      "Add stolen-photo review workflow",
      "Add contact-data access monitoring",
    ],
    relatedLinks: [{ href: "/admin/history?entityType=Property", label: "Open property audit" }],
  },
  {
    slug: "master-data",
    title: "City, Locality and Master Data",
    navLabel: "Master Data",
    eyebrow: "Platform taxonomy",
    description:
      "Manage cities, localities, landmarks, amenities, services, property types, rules, and package feature definitions.",
    mvpStatus: "Planned",
    metrics: [
      { key: "cities", label: "Cities in inventory", helper: "Distinct property cities" },
      { key: "amenities", label: "Amenities/services", helper: "Configured amenities table" },
      { key: "totalProperties", label: "Properties", helper: "Inventory using master data" },
      { key: "totalLeads", label: "Leads", helper: "Demand linked to localities" },
    ],
    controls: [
      "Add/edit cities and localities",
      "Merge duplicate localities",
      "Activate/deactivate amenities",
      "Set display order and SEO-friendly names",
    ],
    queues: [
      "Zero-result search terms",
      "Duplicate locality spellings",
      "Unused amenities",
    ],
    nextSteps: [
      "Add master data CRUD screens",
      "Add locality aliases",
      "Add city/locality SEO metadata",
    ],
    relatedLinks: [{ href: "/admin/properties", label: "Open properties" }],
  },
  {
    slug: "content",
    title: "Content Management",
    navLabel: "Content",
    eyebrow: "Marketing operations",
    description:
      "Control homepage banners, city pages, FAQs, owner guidelines, package copy, SEO text, and policy content.",
    mvpStatus: "Planned",
    metrics: [
      { key: "featuredProperties", label: "Featured listings", helper: "Homepage/promotion inventory" },
      { key: "cities", label: "City coverage", helper: "Cities eligible for landing pages" },
      { key: "approvedProperties", label: "Approved listings", helper: "Public content supply" },
      { key: "totalUsers", label: "User accounts", helper: "Audience base" },
    ],
    controls: [
      "Draft, review, publish and schedule content",
      "Manage homepage sections",
      "Manage SEO titles and descriptions",
      "Version and rollback content",
    ],
    queues: [
      "Unpublished city pages",
      "Expired promotional banners",
      "Policy copy needing review",
    ],
    nextSteps: [
      "Add CMS tables",
      "Add rich text editor",
      "Add publish/version history",
    ],
    relatedLinks: [{ href: "/", label: "Open public homepage" }],
  },
  {
    slug: "notifications",
    title: "Notifications",
    navLabel: "Notifications",
    eyebrow: "Communication controls",
    description:
      "Manage SMS, email, WhatsApp and in-app notification triggers and templates.",
    mvpStatus: "Partial",
    metrics: [
      { key: "newLeads", label: "New leads", helper: "Lead notification candidates" },
      { key: "pendingProperties", label: "Pending properties", helper: "Review notification candidates" },
      { key: "pendingPackageRequests", label: "Package requests", helper: "Package notification candidates" },
      { key: "pendingKycDocuments", label: "KYC reviews", helper: "KYC notification candidates" },
    ],
    controls: [
      "Configure notification templates",
      "Manage provider readiness by channel",
      "Configure billing reminder automation rules",
      "Run billing reminder automation manually",
      "Preview owner-specific billing messages",
      "Record manual delivery attempts",
      "Respect consent and opt-out",
      "Trigger owner/user/admin messages",
    ],
    queues: [
      "Failed SMS/WhatsApp messages",
      "Package expiry reminders",
      "Automation-generated delivery logs",
      "Review decision notifications",
    ],
    nextSteps: [
      "Connect SMS/email/WhatsApp provider adapters",
      "Add background scheduler to run saved automation rules automatically",
      "Add owner consent and opt-out controls",
    ],
    relatedLinks: [
      { href: "/admin/modules/notifications", label: "Open notification templates" },
      { href: "/admin/history", label: "Open audit history" },
    ],
  },
  {
    slug: "reports",
    title: "Reports and Analytics",
    navLabel: "Reports",
    eyebrow: "Decision support",
    description:
      "View growth, inventory, approval, lead, owner, city, package, revenue and admin productivity reports.",
    mvpStatus: "Partial",
    metrics: [
      { key: "totalUsers", label: "Users", helper: "User base" },
      { key: "totalOwners", label: "Owners", helper: "Owner base" },
      { key: "totalProperties", label: "Properties", helper: "Listing supply" },
      { key: "totalLeads", label: "Leads", helper: "Demand volume" },
    ],
    controls: [
      "Filter by date, city, owner, property and status",
      "Export CSV/spreadsheet reports",
      "Save report views",
      "Track conversion and response time",
    ],
    queues: [
      "Zero-result searches",
      "Low-conversion owners",
      "High-demand localities",
    ],
    nextSteps: [
      "Add analytics events",
      "Add saved report views",
      "Add dashboard chart data endpoints",
    ],
    relatedLinks: [{ href: "/admin/dashboard", label: "Open dashboard" }],
  },
  {
    slug: "roles",
    title: "Admin Roles and Permissions",
    navLabel: "Roles",
    eyebrow: "Access control",
    description:
      "Apply least-privilege access for support, review, finance, trust, marketing and auditor roles.",
    mvpStatus: "Partial",
    metrics: [
      { key: "activeAdmins", label: "Active admins", helper: "Admin users with active status" },
      { key: "auditEvents", label: "Audit events", helper: "Sensitive actions tracked" },
      { key: "pendingPackageRequests", label: "Package approvals", helper: "Finance-sensitive queue" },
      { key: "pendingKycDocuments", label: "KYC queue", helper: "Privacy-sensitive queue" },
    ],
    controls: [
      "Define admin role permissions",
      "Restrict contact and KYC access",
      "Require reason for sensitive actions",
      "Audit package and permission changes",
    ],
    queues: [
      "Admins needing role review",
      "Sensitive action audits",
      "Permission change requests",
    ],
    nextSteps: [
      "Add explicit permission table",
      "Add admin account management screen",
      "Add maker-checker for finance/security actions",
    ],
    relatedLinks: [{ href: "/admin/history?actorType=ADMIN", label: "Open admin audit" }],
  },
  {
    slug: "settings",
    title: "Platform Settings",
    navLabel: "Settings",
    eyebrow: "Configuration",
    description:
      "Control supported cities, lead routing, review rules, file-upload limits, feature flags and integrations.",
    mvpStatus: "Planned",
    metrics: [
      { key: "cities", label: "Supported cities", helper: "Currently inferred from inventory" },
      { key: "amenities", label: "Configured amenities", helper: "Amenity/service options" },
      { key: "activeAdmins", label: "Active admins", helper: "Operational users" },
      { key: "auditEvents", label: "Audit events", helper: "Configuration traceability" },
    ],
    controls: [
      "Manage supported cities",
      "Configure lead assignment rules",
      "Configure review rules",
      "Manage provider settings without exposing secrets",
    ],
    queues: [
      "Missing provider configuration",
      "Expired API keys",
      "Feature flags needing review",
    ],
    nextSteps: [
      "Add settings table",
      "Add feature flag controls",
      "Add secret-safe provider configuration",
    ],
    relatedLinks: [{ href: "/admin/history", label: "Open settings audit" }],
  },
  {
    slug: "health",
    title: "Platform Health",
    navLabel: "Health",
    eyebrow: "Technical operations",
    description:
      "Track OTP, SMS, email, WhatsApp, lead-routing, upload, payment, map and background-job health.",
    mvpStatus: "Planned",
    metrics: [
      { key: "auditEvents", label: "Audit events", helper: "Operational events recorded" },
      { key: "newLeads", label: "New leads", helper: "Lead routing workload" },
      { key: "pendingProperties", label: "Pending reviews", helper: "Moderation queue pressure" },
      { key: "pendingPackageRequests", label: "Package requests", helper: "Revenue ops workload" },
    ],
    controls: [
      "Monitor provider failures",
      "Monitor background jobs",
      "Track response time and errors",
      "Escalate security alerts",
    ],
    queues: [
      "OTP/SMS failures",
      "File upload failures",
      "Payment failures",
      "Map/API failures",
    ],
    nextSteps: [
      "Add health-check events",
      "Add provider delivery logs",
      "Add uptime/error monitoring integration",
    ],
    relatedLinks: [{ href: "/admin/history", label: "Open audit history" }],
  },
];

export function getAdminModuleDefinition(slug: string) {
  return adminModuleDefinitions.find((module) => module.slug === slug) ?? null;
}

export const adminCommandCenterNavItems = adminModuleDefinitions.map((module) => ({
  href: `/admin/modules/${module.slug}`,
  label: module.navLabel,
}));
