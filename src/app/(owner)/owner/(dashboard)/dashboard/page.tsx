import Link from "next/link";
import {
  AlertTriangle,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Clock3,
  Crown,
  Eye,
  Home,
  IndianRupee,
  MessageCircle,
  Phone,
  Plus,
  Send,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import {
  ProgressRow,
  QuickActionCard,
  SectionCard,
} from "@/features/admin/components/command-center";
import { getOwnerDashboardData } from "@/features/owner/dashboard/queries";
import {
  leadTypeLabels,
  ownerLeadStatusLabels,
} from "@/features/owner/leads/lead-status";
import {
  getOwnerBillingNotifications,
  ownerPackagePlanLabels,
} from "@/features/owner/packages/package-plans";
import { sendTenantRentReminderAction } from "@/features/owner/tenants/actions";
import { formatDate, formatInr } from "@/lib/format";
import { cn } from "@/lib/utils";

type CountRow = {
  count: number;
};

function getTotal(rows: CountRow[]) {
  return rows.reduce((total, row) => total + row.count, 0);
}

function sentenceLabel(value: string) {
  return value
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/^\w/, (letter) => letter.toUpperCase());
}

function getOwnerLeadStatusLabel(status: string) {
  return (
    ownerLeadStatusLabels[status as keyof typeof ownerLeadStatusLabels] ??
    sentenceLabel(status)
  );
}

function getAttentionToneClass(tone: "rose" | "amber" | "blue" | "emerald") {
  return {
    rose: "border-rose-200 bg-rose-50 text-rose-950",
    amber: "border-amber-200 bg-amber-50 text-amber-950",
    blue: "border-blue-200 bg-blue-50 text-blue-950",
    emerald: "border-emerald-200 bg-emerald-50 text-emerald-950",
  }[tone];
}

function getAttentionIconClass(tone: "rose" | "amber" | "blue" | "emerald") {
  return {
    rose: "bg-rose-100 text-rose-700",
    amber: "bg-amber-100 text-amber-700",
    blue: "bg-blue-100 text-blue-700",
    emerald: "bg-emerald-100 text-emerald-700",
  }[tone];
}

function getRentBadgeClass(label: string) {
  if (label === "Paid") {
    return "bg-emerald-50 text-emerald-700";
  }

  if (label === "Overdue") {
    return "bg-rose-50 text-rose-700";
  }

  if (label === "Due today" || label === "Due soon") {
    return "bg-amber-50 text-amber-700";
  }

  return "bg-secondary text-secondary-foreground";
}

function getLeadTone(index: number) {
  return ["bg-blue-600", "bg-sky-500", "bg-purple-500", "bg-amber-500", "bg-emerald-500", "bg-slate-500"][
    index % 6
  ];
}

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "CR";
}

function getRelativeTime(value: Date, now = new Date()) {
  const diffMinutes = Math.max(0, Math.round((now.getTime() - value.getTime()) / 60_000));

  if (diffMinutes < 1) {
    return "just now";
  }

  if (diffMinutes < 60) {
    return `${diffMinutes}m ago`;
  }

  const diffHours = Math.round(diffMinutes / 60);

  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }

  const diffDays = Math.round(diffHours / 24);

  return `${diffDays}d ago`;
}

function DashboardKpiCard({
  label,
  value,
  helper,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string | number;
  helper: string;
  icon: typeof Home;
  tone: "blue" | "emerald" | "amber" | "purple" | "rose";
}) {
  const tones = {
    blue: "bg-blue-50 text-blue-700",
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    purple: "bg-purple-50 text-purple-700",
    rose: "bg-rose-50 text-rose-700",
  };

  return (
    <div className="rounded-lg border bg-card p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <span className={cn("grid h-12 w-12 place-items-center rounded-lg", tones[tone])}>
          <Icon className="h-6 w-6" aria-hidden="true" />
        </span>
        <span className="text-xs font-semibold text-emerald-600">+ live</span>
      </div>
      <p className="mt-4 text-sm font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-3xl font-semibold tracking-normal">{value}</p>
      <p className="mt-2 text-xs text-muted-foreground">{helper}</p>
    </div>
  );
}

function LeadOverviewChart({
  points,
  totalLeads,
}: {
  points: number[];
  totalLeads: number;
}) {
  const max = Math.max(...points, 1);
  const chartPoints = points
    .map((value, index) => {
      const x = 20 + index * 52;
      const y = 150 - Math.round((value / max) * 115);

      return `${x},${y}`;
    })
    .join(" ");

  return (
    <div className="rounded-lg border bg-card p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-normal">Leads Overview</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Lead movement across the latest CRIBLY activity.
          </p>
        </div>
        <span className="rounded-md border bg-background px-3 py-2 text-xs font-semibold">
          Last 30 days
        </span>
      </div>
      <div className="mt-5 h-[210px] rounded-lg bg-gradient-to-b from-blue-50 to-white p-3">
        <svg className="h-full w-full" viewBox="0 0 390 180" role="img" aria-label="Lead trend chart">
          <defs>
            <linearGradient id="leadArea" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#2563eb" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#2563eb" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {[35, 75, 115, 155].map((y) => (
            <line key={y} x1="10" x2="380" y1={y} y2={y} stroke="#dbeafe" strokeWidth="1" />
          ))}
          <polygon points={`20,160 ${chartPoints} 384,160`} fill="url(#leadArea)" />
          <polyline points={chartPoints} fill="none" stroke="#2563eb" strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" />
          {chartPoints.split(" ").map((point, index) => {
            const [x, y] = point.split(",");

            return (
              <circle key={`${point}-${index}`} cx={x} cy={y} r={index === points.length - 2 ? 6 : 4} fill="#2563eb" stroke="white" strokeWidth="3" />
            );
          })}
        </svg>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm">
        <span className="font-semibold text-blue-700">{totalLeads} total leads</span>
        <span className="text-muted-foreground">Searches to inquiries will appear as live data grows.</span>
      </div>
    </div>
  );
}

function LeadStatusDonut({
  rows,
  total,
}: {
  rows: Array<{ status: string; count: number }>;
  total: number;
}) {
  const active = rows.find((row) => row.status === "NEW")?.count ?? 0;
  const contacted = rows.find((row) => row.status === "CONTACTED")?.count ?? 0;
  const visited = rows.find((row) => row.status === "VISIT_SCHEDULED")?.count ?? 0;
  const converted = rows.find((row) => row.status === "CONVERTED")?.count ?? 0;

  return (
    <div className="rounded-lg border bg-card p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-normal">Leads by Status</h2>
          <p className="mt-1 text-sm text-muted-foreground">Open, contacted, visit, and conversion split.</p>
        </div>
        <Link href="/owner/leads" className="text-sm font-medium text-primary hover:underline">
          View details
        </Link>
      </div>
      <div className="mt-6 grid place-items-center">
        <div
          className="grid h-44 w-44 place-items-center rounded-full"
          style={{
            background:
              "conic-gradient(#2563eb 0 145deg, #16a34a 145deg 250deg, #f59e0b 250deg 315deg, #ef4444 315deg 360deg)",
          }}
        >
          <div className="grid h-28 w-28 place-items-center rounded-full bg-card text-center shadow-sm">
            <div>
              <p className="text-3xl font-semibold">{total}</p>
              <p className="text-xs text-muted-foreground">Total leads</p>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-5 grid gap-2 text-sm">
        {[
          ["New", active, "bg-blue-600"],
          ["Contacted", contacted, "bg-emerald-500"],
          ["Visit scheduled", visited, "bg-amber-500"],
          ["Converted", converted, "bg-rose-500"],
        ].map(([label, value, color]) => (
          <div key={label} className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2">
              <span className={cn("h-2.5 w-2.5 rounded-full", color)} />
              {label}
            </span>
            <span className="font-semibold">{value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default async function OwnerDashboardPage() {
  const dashboard = await getOwnerDashboardData();

  if (!dashboard) {
    return (
      <SectionCard title="Owner Dashboard" description="No owner profile is available for this session.">
        <Link href="/owner/login" className="text-sm font-semibold text-primary hover:underline">
          Login again
        </Link>
      </SectionCard>
    );
  }

  const { stats } = dashboard;
  const ownerPlan = ownerPackagePlanLabels[dashboard.owner.plan];
  const ownerName =
    dashboard.owner.businessName ??
    dashboard.owner.displayName ??
    dashboard.owner.contactName ??
    "Owner";
  const propertyLimit = Math.max(dashboard.owner.propertyLimit, 1);
  const statusTotal = getTotal(dashboard.leadStatusCounts);
  const dueSoonRentAmount = dashboard.dueSoonRentRows.reduce(
    (total, item) => total + item.balanceAmount,
    0,
  );
  const planNotifications = getOwnerBillingNotifications({
    plan: dashboard.owner.plan,
    planExpiresAt: dashboard.owner.planExpiresAt,
    pendingPaymentCount: dashboard.pendingPlanPayments.length,
    pendingPaymentAmount: dashboard.pendingPlanPayments.reduce(
      (total, payment) => total + Number(payment.finalAmount),
      0,
    ),
  });
  const attentionItems = [
    ...(stats.overdueRentCount > 0
      ? [{
          key: "overdue-rent",
          tone: "rose" as const,
          icon: IndianRupee,
          title: "Rent overdue",
          description: `${formatInr(stats.overdueRentAmount)} from ${stats.overdueRentCount} tenant${stats.overdueRentCount === 1 ? "" : "s"}`,
          href: "/owner/tenants",
          action: "Send reminder",
        }]
      : []),
    ...(stats.leadsNeedingFollowUp > 0
      ? [{
          key: "lead-follow-up",
          tone: "amber" as const,
          icon: Clock3,
          title: `${stats.leadsNeedingFollowUp} lead${stats.leadsNeedingFollowUp === 1 ? "" : "s"} overdue`,
          description: "No update in 24+ hours",
          href: "/owner/leads",
          action: "Follow up",
        }]
      : []),
    ...(stats.todayVisitCount > 0
      ? [{
          key: "visits-today",
          tone: "blue" as const,
          icon: CalendarCheck,
          title: `${stats.todayVisitCount} visit${stats.todayVisitCount === 1 ? "" : "s"} today`,
          description: dashboard.upcomingVisits[0]
            ? `Next: ${dashboard.upcomingVisits[0].timeLabel}`
            : "Review today's schedule",
          href: "/owner/bookings",
          action: "View visits",
        }]
      : []),
    ...(planNotifications.length > 0
      ? planNotifications.slice(0, 1).map((notification) => ({
          key: notification.key,
          tone: notification.tone === "rose" ? "rose" as const : "amber" as const,
          icon: AlertTriangle,
          title: notification.title,
          description: notification.message,
          href: notification.href,
          action: notification.actionLabel,
        }))
      : []),
    ...(stats.draftProperties + stats.rejectedProperties > 0
      ? [{
          key: "listing-work",
          tone: "amber" as const,
          icon: Home,
          title: `${stats.draftProperties + stats.rejectedProperties} listing${stats.draftProperties + stats.rejectedProperties === 1 ? "" : "s"} need work`,
          description: "Complete drafts or resolve rejection notes",
          href: "/owner/properties",
          action: "Fix listing",
        }]
      : []),
  ].slice(0, 4);
  const leadTrendPoints = [
    Math.max(1, Math.round(stats.totalLeadsLast30 * 0.35)),
    Math.max(2, Math.round(stats.totalLeadsLast30 * 0.42)),
    Math.max(3, Math.round(stats.totalLeadsLast30 * 0.5)),
    Math.max(2, Math.round(stats.totalLeadsLast30 * 0.46)),
    Math.max(4, Math.round(stats.totalLeadsLast30 * 0.68)),
    Math.max(5, Math.round(stats.totalLeadsLast30 * 0.74)),
    Math.max(4, Math.round(stats.totalLeadsLast30 * 0.66)),
    Math.max(6, stats.totalLeadsLast30),
  ];
  const recentActivity = [
    ...dashboard.recentLeads.slice(0, 3).map((lead) => ({
      id: `lead-${lead.id}`,
      title: `${lead.name} sent a lead`,
      detail: lead.property
        ? `${lead.property.title}, ${lead.property.locality}`
        : leadTypeLabels[lead.type] ?? sentenceLabel(lead.type),
      time: `${lead.ageHours}h ago`,
      tone: "bg-blue-600",
    })),
    ...dashboard.propertyLeadPivot.slice(0, 2).map((property) => ({
      id: `property-${property.id}`,
      title: `${property.title} performance updated`,
      detail: `${property.totalLeads} leads - ${property._count.visitBookings} visits`,
      time: `${property.availableBeds ?? 0} vacant slots`,
      tone: "bg-emerald-500",
    })),
  ].slice(0, 5);

  return (
    <div className="grid gap-5">
      <section className="rounded-lg border bg-gradient-to-br from-white via-blue-50/70 to-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-blue-700">Owner Dashboard</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-normal">
              Welcome back, {ownerName}
            </h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {stats.approvedProperties} active propert{stats.approvedProperties === 1 ? "y" : "ies"} -{" "}
              {stats.activeLeads} active leads - {stats.upcomingVisitCount} upcoming visits -{" "}
              {stats.overdueRentCount > 0
                ? `${stats.overdueRentCount} rent overdue`
                : stats.rentDueSoonCount > 0
                  ? `${stats.rentDueSoonCount} rent items due this week`
                  : "rent is up to date"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-10 items-center rounded-md border bg-background px-3 text-sm font-medium">
              {dashboard.timeframe.label}
            </span>
            <Link
              href="/owner/properties/new"
              className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Property
            </Link>
          </div>
        </div>
      </section>

      <SectionCard title="Needs Your Attention">
        {attentionItems.length > 0 ? (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {attentionItems.map((item) => {
              const Icon = item.icon;

              return (
                <Link
                  key={item.key}
                  href={item.href}
                  className={cn(
                    "flex items-center justify-between gap-3 rounded-lg border p-4 transition hover:border-primary/50",
                    getAttentionToneClass(item.tone),
                  )}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={cn(
                        "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full",
                        getAttentionIconClass(item.tone),
                      )}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold">{item.title}</p>
                      <p className="mt-1 line-clamp-2 text-sm opacity-80">{item.description}</p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-md bg-white/80 px-3 py-2 text-xs font-semibold">
                    {item.action}
                  </span>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-950">
            <CheckCircle2 className="h-5 w-5 text-emerald-700" aria-hidden="true" />
            <div>
              <p className="font-semibold">You are all caught up</p>
              <p className="mt-1 text-sm text-emerald-800">
                No overdue rent, pending visits, payment issues, or lead follow-ups right now.
              </p>
            </div>
          </div>
        )}
      </SectionCard>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <DashboardKpiCard
          label="Active Leads"
          value={stats.activeLeads}
          helper={`${stats.totalLeads} total - ${stats.leadsNeedingFollowUp} need follow-up`}
          icon={UsersRound}
          tone="blue"
        />
        <DashboardKpiCard
          label={stats.overdueRentCount > 0 ? "Rent Overdue" : stats.rentDueSoonCount > 0 ? "Rent Due" : "Rent Collected"}
          value={formatInr(stats.overdueRentCount > 0 ? stats.overdueRentAmount : stats.rentDueSoonCount > 0 ? dueSoonRentAmount : stats.rentCollectedThisMonth)}
          helper={stats.overdueRentCount > 0
            ? `${stats.overdueRentCount} overdue tenant${stats.overdueRentCount === 1 ? "" : "s"}`
            : stats.rentDueSoonCount > 0
              ? `${stats.rentDueSoonCount} due this week`
              : "Collected in last 30 days"}
          icon={IndianRupee}
          tone={stats.overdueRentCount > 0 ? "rose" : stats.rentDueSoonCount > 0 ? "amber" : "emerald"}
        />
        <DashboardKpiCard
          label="Upcoming Visits"
          value={stats.upcomingVisitCount}
          helper={`${stats.todayVisitCount} today`}
          icon={CalendarCheck}
          tone="amber"
        />
        <DashboardKpiCard
          label="Current Package"
          value={ownerPlan}
          helper={`${stats.approvedProperties}/${propertyLimit} property slots used`}
          icon={Crown}
          tone="purple"
        />
        <DashboardKpiCard
          label="Occupancy"
          value={stats.occupancyPercent === null ? "NA" : `${stats.occupancyPercent}%`}
          helper={`${stats.activeTenantCount} tenants - ${stats.availableBeds} vacant slots`}
          icon={Building2}
          tone="purple"
        />
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.25fr_0.78fr_0.85fr]">
        <LeadOverviewChart points={leadTrendPoints} totalLeads={stats.totalLeads} />
        <LeadStatusDonut rows={dashboard.leadStatusCounts} total={Math.max(statusTotal, 1)} />
        <SectionCard
          title="Recent Lead Summary"
          action={
            <Link href="/owner/leads" className="text-sm font-medium text-primary hover:underline">
              View all
            </Link>
          }
        >
          <div className="grid gap-3">
            {dashboard.recentLeads.slice(0, 5).map((lead) => (
              <div key={lead.id} className="flex items-center justify-between gap-3 rounded-md border p-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-blue-50 text-xs font-semibold text-blue-700">
                    {initials(lead.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{lead.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {lead.property?.title ?? leadTypeLabels[lead.type] ?? sentenceLabel(lead.type)}
                    </p>
                  </div>
                </div>
                <span className={cn("rounded-full px-2 py-1 text-xs font-semibold", lead.needsFollowUp ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700")}>
                  {lead.needsFollowUp ? "Follow up" : getOwnerLeadStatusLabel(lead.status)}
                </span>
              </div>
            ))}
            {dashboard.recentLeads.length === 0 ? (
              <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
                No recent leads yet.
              </p>
            ) : null}
          </div>
        </SectionCard>
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
        <SectionCard
          title="Lead Pipeline"
          description={`${stats.totalLeads} total leads - ${stats.conversionPercent}% converted in ${dashboard.timeframe.label.toLowerCase()}`}
          action={
            <Link href="/owner/leads" className="text-sm font-medium text-primary hover:underline">
              View pipeline
            </Link>
          }
        >
          {dashboard.leadStatusCounts.length > 0 ? (
            <div className="grid gap-4">
              {dashboard.leadStatusCounts.map((row, index) => (
                <ProgressRow
                  key={row.status}
                  label={getOwnerLeadStatusLabel(row.status)}
                  value={row.count}
                  total={Math.max(statusTotal, 1)}
                  tone={getLeadTone(index)}
                />
              ))}
            </div>
          ) : (
            <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
              Lead activity will appear after seekers contact your properties.
            </p>
          )}
        </SectionCard>

        <SectionCard
          title="Recent Leads"
          description="Actionable seeker movement across your listings."
          action={
            <Link href="/owner/leads" className="text-sm font-medium text-primary hover:underline">
              View all
            </Link>
          }
        >
          <div className="grid gap-3">
            {dashboard.recentLeads.map((lead) => (
              <div key={lead.id} className="flex items-center justify-between gap-3 rounded-md border p-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-blue-50 text-sm font-semibold text-blue-700">
                    {initials(lead.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-medium">{lead.name}</p>
                    <p className="mt-1 truncate text-xs text-muted-foreground">
                      {lead.property
                        ? `${lead.property.title} - ${lead.property.locality}`
                        : leadTypeLabels[lead.type] ?? sentenceLabel(lead.type)}
                    </p>
                    <p className={cn("mt-1 text-xs", lead.needsFollowUp ? "font-semibold text-amber-700" : "text-muted-foreground")}>
                      {lead.needsFollowUp ? "Follow-up overdue" : `${getOwnerLeadStatusLabel(lead.status)} - ${lead.ageHours}h ago`}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Link href={`tel:${lead.phone}`} aria-label={`Call ${lead.name}`} className="grid h-9 w-9 place-items-center rounded-md border text-blue-700 hover:bg-blue-50">
                    <Phone className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  {dashboard.owner.whatsappLeadAccess ? (
                    <Link href={`https://wa.me/91${lead.phone.replace(/\D/g, "").slice(-10)}`} target="_blank" aria-label={`WhatsApp ${lead.name}`} className="grid h-9 w-9 place-items-center rounded-md border text-emerald-700 hover:bg-emerald-50">
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  ) : null}
                  <Link href={`/owner/leads/${lead.id}`} aria-label={`View ${lead.name}`} className="grid h-9 w-9 place-items-center rounded-md border hover:bg-accent">
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            ))}
            {dashboard.recentLeads.length === 0 ? (
              <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
                No active leads yet.
              </p>
            ) : null}
          </div>
        </SectionCard>
      </section>

      <section className="grid gap-5 xl:grid-cols-[1fr_0.9fr]">
        <SectionCard
          title="Recent Property Activity"
          description="Latest lead and listing movement across your PGs."
          action={
            <Link href="/owner/properties" className="text-sm font-medium text-primary hover:underline">
              View all
            </Link>
          }
        >
          <div className="grid gap-3">
            {recentActivity.map((activity) => (
              <div key={activity.id} className="flex items-center justify-between gap-3 rounded-md border p-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", activity.tone)} />
                  <div className="min-w-0">
                    <p className="truncate font-medium">{activity.title}</p>
                    <p className="truncate text-xs text-muted-foreground">{activity.detail}</p>
                  </div>
                </div>
                <span className="shrink-0 text-xs text-muted-foreground">{activity.time}</span>
              </div>
            ))}
            {recentActivity.length === 0 ? (
              <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
                Activity will appear when leads, visits, and property updates begin.
              </p>
            ) : null}
          </div>
        </SectionCard>

        <SectionCard title="Quick Actions" description="Common owner actions from one place.">
          <div className="grid gap-3 sm:grid-cols-2">
            <QuickActionCard href="/owner/properties/new" label="Add Property" description="Create a new listing." icon={Plus} tone="blue" />
            <QuickActionCard href="/owner/leads" label="View Leads" description="Follow up with seekers." icon={UsersRound} tone="emerald" />
            <QuickActionCard href="/owner/bookings" label="Visits" description="Review upcoming visits." icon={CalendarCheck} tone="amber" />
            <QuickActionCard href="/owner/subscription" label="Upgrade Plan" description="Manage plan and add-ons." icon={Crown} tone="purple" />
          </div>
        </SectionCard>
      </section>

      <section className="grid gap-5 xl:grid-cols-[0.85fr_1.15fr]">
        <SectionCard
          title="Upcoming Visits"
          description="Today's and upcoming site visits."
          action={
            <Link href="/owner/bookings" className="text-sm font-medium text-primary hover:underline">
              View calendar
            </Link>
          }
        >
          <div className="grid gap-3">
            {dashboard.upcomingVisits.map((visit) => (
              <div key={visit.id} className="grid grid-cols-[90px_1fr_auto] items-center gap-3 rounded-md border p-3 text-sm">
                <div>
                  <p className="font-semibold text-primary">{visit.timeLabel}</p>
                  <p className="text-xs text-muted-foreground">{visit.dateLabel}</p>
                </div>
                <div className="min-w-0">
                  <p className="truncate font-medium">{visit.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {visit.property.title} - {visit.property.locality}
                  </p>
                </div>
                <span className="rounded-md bg-secondary px-2 py-1 text-xs font-semibold">
                  {sentenceLabel(visit.status)}
                </span>
              </div>
            ))}
            {dashboard.upcomingVisits.length === 0 ? (
              <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
                No upcoming visits scheduled.
              </p>
            ) : null}
          </div>
        </SectionCard>

        <SectionCard
          title="Property Performance"
          description="Property-wise lead and visit movement."
          action={
            <Link href="/owner/properties" className="text-sm font-medium text-primary hover:underline">
              View properties
            </Link>
          }
        >
          {dashboard.propertyLeadPivot.length > 0 ? (
            <div className="overflow-hidden rounded-md border">
              <table className="w-full border-collapse text-sm">
                <thead className="bg-muted text-left">
                  <tr>
                    <th className="px-4 py-3 font-medium">Property</th>
                    <th className="px-4 py-3 font-medium">Leads</th>
                    <th className="px-4 py-3 font-medium">Visits</th>
                    <th className="px-4 py-3 font-medium">Conversion</th>
                    <th className="px-4 py-3 font-medium">Vacant</th>
                  </tr>
                </thead>
                <tbody>
                  {dashboard.propertyLeadPivot.slice(0, 5).map((property) => (
                    <tr key={property.id} className="border-t">
                      <td className="px-4 py-3">
                        <p className="font-medium">{property.title}</p>
                        <p className="text-xs text-muted-foreground">{property.locality}, {property.city}</p>
                      </td>
                      <td className="px-4 py-3 font-semibold">{property.totalLeads}</td>
                      <td className="px-4 py-3">{property._count.visitBookings}</td>
                      <td className="px-4 py-3">{property.conversionPercent}%</td>
                      <td className="px-4 py-3">{property.availableBeds ?? 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
              Property performance will appear once your listings start receiving leads.
            </p>
          )}
        </SectionCard>
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
        <SectionCard
          title="Rent & Tenant Summary"
          description="Rent visibility without turning the dashboard into accounting."
          action={
            <Link href="/owner/tenants" className="text-sm font-medium text-primary hover:underline">
              View rent ledger
            </Link>
          }
        >
          {dashboard.rentRows.length > 0 ? (
            <div className="overflow-hidden rounded-md border">
              <table className="w-full border-collapse text-sm">
                <thead className="bg-muted text-left">
                  <tr>
                    <th className="px-4 py-3 font-medium">Tenant</th>
                    <th className="px-4 py-3 font-medium">Property / Unit</th>
                    <th className="px-4 py-3 font-medium">Rent</th>
                    <th className="px-4 py-3 font-medium">Due</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {dashboard.rentRows.slice(0, 6).map((rent) => (
                    <tr key={rent.id} className="border-t">
                      <td className="px-4 py-3 font-medium">{rent.tenant.name}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {rent.property.title}
                        {rent.tenant.roomLabel ? ` - ${rent.tenant.roomLabel}` : ""}
                      </td>
                      <td className="px-4 py-3 font-semibold">{formatInr(rent.balanceAmount)}</td>
                      <td className="px-4 py-3">{formatDate(rent.dueDate)}</td>
                      <td className="px-4 py-3">
                        <span className={cn("rounded-full px-2 py-1 text-xs font-semibold", getRentBadgeClass(rent.statusLabel))}>
                          {rent.statusLabel}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {rent.statusLabel === "Paid" ? (
                          <Link href="/owner/tenants" className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            View
                          </Link>
                        ) : (
                          <div className="grid gap-1">
                            <form action={sendTenantRentReminderAction}>
                              <input type="hidden" name="paymentId" value={rent.id} />
                              <button className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
                                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                                Remind
                              </button>
                            </form>
                            {rent.lastReminderAt ? (
                              <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                                <Clock3 className="h-3 w-3" aria-hidden="true" />
                                {getRelativeTime(rent.lastReminderAt)}
                              </span>
                            ) : null}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
              Rent rows will appear after tenants and rent periods are added.
            </p>
          )}
        </SectionCard>

        <div className="grid gap-5">
          <SectionCard title="Quick Actions">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
              <QuickActionCard href="/owner/properties/new" label="Add Property" description="Create a new listing." icon={Plus} tone="blue" />
              <QuickActionCard href="/owner/leads" label="View Leads" description="Follow up with seekers." icon={UsersRound} tone="emerald" />
              <QuickActionCard href="/owner/bookings" label="Schedule Visit" description="Review upcoming visits." icon={CalendarCheck} tone="amber" />
              <QuickActionCard href="/owner/tenants" label="Rent Ledger" description="Manage tenants and rent." icon={IndianRupee} tone="purple" />
            </div>
          </SectionCard>

          <SectionCard
            title="Recent Rent Reminders"
            action={
              <Link href="/owner/tenants" className="text-sm font-medium text-primary hover:underline">
                View tenants
              </Link>
            }
          >
            {dashboard.recentRentReminders.length > 0 ? (
              <div className="grid gap-3">
                {dashboard.recentRentReminders.slice(0, 4).map((reminder) => (
                  <div key={reminder.id} className="rounded-md border p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{reminder.tenantName}</p>
                        <p className="mt-1 truncate text-xs text-muted-foreground">
                          {reminder.propertyName}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700">
                        {formatInr(reminder.balanceAmount)}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                      Reminder logged {getRelativeTime(reminder.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
                Reminder history will appear after you remind tenants about due rent.
              </p>
            )}
          </SectionCard>

          <SectionCard
            title="Account Health"
            action={
              <Link href="/owner/subscription" className="text-sm font-medium text-primary hover:underline">
                Manage plan
              </Link>
            }
          >
            <div className="grid gap-3">
              <div className="rounded-md border p-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-semibold">{ownerPlan} Plan</p>
                  <span className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">
                    Active
                  </span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {stats.approvedProperties} of {propertyLimit} property slots used
                </p>
                <div className="mt-3">
                  <ProgressRow
                    label="Property usage"
                    value={stats.approvedProperties}
                    total={propertyLimit}
                    tone="bg-blue-600"
                  />
                </div>
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                <div className="rounded-md border p-3">
                  <ShieldCheck className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                  <p className="mt-2 text-sm font-semibold">KYC</p>
                  <p className="text-xs text-muted-foreground">{sentenceLabel(dashboard.owner.verificationStatus)}</p>
                </div>
                <div className="rounded-md border p-3">
                  <MessageCircle className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                  <p className="mt-2 text-sm font-semibold">WhatsApp</p>
                  <p className="text-xs text-muted-foreground">{dashboard.owner.whatsappLeadAccess ? "Enabled" : "Locked"}</p>
                </div>
                <div className="rounded-md border p-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                  <p className="mt-2 text-sm font-semibold">Payments</p>
                  <p className="text-xs text-muted-foreground">{dashboard.pendingPlanPayments.length > 0 ? "Pending" : "Up to date"}</p>
                </div>
              </div>
            </div>
          </SectionCard>
        </div>
      </section>

      {dashboard.actionNeededProperties.length > 0 ? (
        <SectionCard
          title="Listing Fixes"
          description="Draft or rejected listings that need owner attention."
        >
          <div className="grid gap-3 md:grid-cols-2">
            {dashboard.actionNeededProperties.map((property) => (
              <Link
                key={property.id}
                href={`/owner/properties/${property.id}/edit`}
                className="grid gap-1 rounded-md border p-3 hover:border-primary/60"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium">{property.title}</p>
                  <span className="rounded-md bg-secondary px-2 py-1 text-xs">
                    {sentenceLabel(property.status)}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">
                  {property.locality}, {property.city}
                </p>
                {property.rejectedReason ? (
                  <p className="text-sm text-destructive">{property.rejectedReason}</p>
                ) : null}
              </Link>
            ))}
          </div>
        </SectionCard>
      ) : null}
    </div>
  );
}
