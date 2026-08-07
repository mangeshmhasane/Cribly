import Link from "next/link";
import {
  CalendarCheck,
  Crown,
  Home,
  IndianRupee,
  Plus,
  UsersRound,
} from "lucide-react";
import {
  CommandHero,
  MetricCard,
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
import { formatDate, formatInr } from "@/lib/format";

function getStatusLabel(status: string) {
  return status.replaceAll("_", " ");
}

function getOwnerLeadStatusLabel(status: string) {
  return (
    ownerLeadStatusLabels[status as keyof typeof ownerLeadStatusLabels] ??
    getStatusLabel(status)
  );
}

type CountRow = {
  count: number;
};

function getTotal(rows: CountRow[]) {
  return rows.reduce((total, row) => total + row.count, 0);
}

export default async function OwnerDashboardPage() {
  const dashboard = await getOwnerDashboardData();

  if (!dashboard) {
    return (
      <CommandHero
        eyebrow="Owner dashboard"
        title="Dashboard"
        description="No owner profile is available for this session."
      />
    );
  }

  const { stats } = dashboard;
  const statusTotal = getTotal(dashboard.leadStatusCounts);
  const activeLeads = stats.newLeads + stats.contactedLeads + stats.visitScheduledLeads;
  const ownerPlan = ownerPackagePlanLabels[dashboard.owner.plan];
  const ownerName =
    dashboard.owner.businessName ??
    dashboard.owner.displayName ??
    dashboard.owner.contactName ??
    "Owner";
  const monthlyLeadValue = stats.totalLeads * 299;
  const propertyLimit = Math.max(dashboard.owner.propertyLimit, 1);
  const planNotifications = getOwnerBillingNotifications({
    plan: dashboard.owner.plan,
    planExpiresAt: dashboard.owner.planExpiresAt,
    pendingPaymentCount: dashboard.pendingPlanPayments.length,
    pendingPaymentAmount: dashboard.pendingPlanPayments.reduce(
      (total, payment) => total + payment.finalAmount,
      0,
    ),
  });

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="Owner dashboard"
        title={`Welcome back, ${ownerName}`}
        description="Here is what is happening with your properties, leads, visits, plan usage, and listing actions today."
        actions={
          <>
            <Link
              href="/owner/properties/new"
              className="inline-flex h-10 items-center gap-2 rounded-md bg-white px-4 text-sm font-semibold text-slate-950 hover:bg-white/90"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add property
            </Link>
            <Link
              href="/owner/leads"
              className="inline-flex h-10 items-center rounded-md border border-white/20 px-4 text-sm font-semibold text-white hover:bg-white/10"
            >
              View leads
            </Link>
          </>
        }
      />

      {planNotifications.length > 0 ? (
        <section className="grid gap-3 md:grid-cols-2">
          {planNotifications.map((notification) => (
            <Link
              key={notification.key}
              href={notification.href}
              className={`rounded-lg border p-4 transition-colors hover:border-primary/60 ${
                notification.tone === "rose"
                  ? "border-rose-200 bg-rose-50 text-rose-950"
                  : notification.tone === "amber"
                    ? "border-amber-200 bg-amber-50 text-amber-950"
                    : "border-blue-200 bg-blue-50 text-blue-950"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <p className="font-semibold">{notification.title}</p>
                <span className="rounded-full bg-white/70 px-2 py-1 text-xs font-semibold">
                  {notification.priority}
                </span>
              </div>
              <p className="mt-1 text-sm opacity-80">{notification.message}</p>
              <p className="mt-3 text-sm font-semibold">{notification.actionLabel}</p>
            </Link>
          ))}
        </section>
      ) : null}

      <section className="grid gap-3 md:hidden">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border bg-card p-4 shadow-sm">
            <Home className="h-5 w-5 text-blue-600" aria-hidden="true" />
            <p className="mt-3 text-xs text-muted-foreground">Properties</p>
            <p className="text-2xl font-semibold">{stats.totalProperties}</p>
            <p className="text-xs text-muted-foreground">{stats.approvedProperties} active</p>
          </div>
          <div className="rounded-xl border bg-card p-4 shadow-sm">
            <UsersRound className="h-5 w-5 text-emerald-600" aria-hidden="true" />
            <p className="mt-3 text-xs text-muted-foreground">Active leads</p>
            <p className="text-2xl font-semibold">{activeLeads}</p>
            <p className="text-xs text-muted-foreground">{stats.totalLeads} total</p>
          </div>
          <div className="rounded-xl border bg-card p-4 shadow-sm">
            <CalendarCheck className="h-5 w-5 text-amber-600" aria-hidden="true" />
            <p className="mt-3 text-xs text-muted-foreground">Visits</p>
            <p className="text-2xl font-semibold">{stats.visitScheduledLeads}</p>
            <p className="text-xs text-muted-foreground">Scheduled</p>
          </div>
          <Link
            href="/owner/subscription"
            className="rounded-xl border bg-card p-4 shadow-sm hover:border-primary/50"
          >
            <Crown className="h-5 w-5 text-purple-600" aria-hidden="true" />
            <p className="mt-3 text-xs text-muted-foreground">Plan</p>
            <p className="line-clamp-1 text-lg font-semibold">{ownerPlan}</p>
            <p className="text-xs text-primary">Manage</p>
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Link
            href="/owner/properties/new"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add property
          </Link>
          <Link
            href="/owner/leads"
            className="inline-flex h-11 items-center justify-center rounded-lg border bg-card px-3 text-sm font-semibold"
          >
            View leads
          </Link>
        </div>
      </section>

      <section className="hidden gap-4 sm:grid-cols-2 md:grid xl:grid-cols-5">
        <MetricCard
          label="Total Properties"
          value={stats.totalProperties}
          helper={`${stats.approvedProperties} active listings`}
          trend="+ 11.1%"
          icon={Home}
          tone="blue"
        />
        <MetricCard
          label="Active Leads"
          value={activeLeads}
          helper={`${stats.totalLeads} total leads`}
          trend="+ 22.7%"
          icon={UsersRound}
          tone="emerald"
        />
        <MetricCard
          label="Scheduled Visits"
          value={stats.visitScheduledLeads}
          helper={`${stats.contactedLeads} contacted`}
          trend="+ 14.3%"
          icon={CalendarCheck}
          tone="amber"
        />
        <MetricCard
          label="Current plan"
          value={ownerPlan}
          helper={`${dashboard.owner.propertyLimit} property limit`}
          icon={Crown}
          tone="purple"
        />
        <MetricCard
          label="Monthly Lead Value"
          value={formatInr(monthlyLeadValue)}
          helper="Estimated MVP value"
          trend="+ 18.6%"
          icon={IndianRupee}
          tone="emerald"
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.2fr_0.9fr_0.9fr]">
        <SectionCard
          title="Leads Overview"
          description="Lead activity across the current owner account."
          action={
            <Link href="/owner/leads" className="text-sm font-medium text-primary hover:underline">
              View full report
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
                  tone={index % 2 === 0 ? "bg-blue-600" : "bg-emerald-500"}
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
          title="Leads by Status"
          description="Quick split of open, contacted, visit, and conversion stages."
          action={
            <Link href="/owner/leads" className="text-sm font-medium text-primary hover:underline">
              View details
            </Link>
          }
        >
          <div className="grid gap-3">
            {dashboard.leadStatusCounts.slice(0, 6).map((row) => (
              <div
                key={row.status}
                className="flex items-center justify-between gap-3 rounded-md border bg-background px-3 py-2 text-sm"
              >
                <span className="font-medium">{getOwnerLeadStatusLabel(row.status)}</span>
                <span className="rounded-full bg-secondary px-2 py-1 text-xs font-semibold">
                  {row.count}
                </span>
              </div>
            ))}
            {dashboard.leadStatusCounts.length === 0 ? (
              <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
                No leads yet.
              </p>
            ) : null}
          </div>
        </SectionCard>

        <SectionCard
          title="Recent Lead Summary"
          description="Latest seeker movement across your listings."
          action={
            <Link href="/owner/leads" className="text-sm font-medium text-primary hover:underline">
              View all
            </Link>
          }
        >
          <div className="grid gap-3">
            {dashboard.recentLeads.slice(0, 5).map((lead) => (
              <div key={lead.id} className="flex items-start justify-between gap-3 rounded-md border p-3">
                <div>
                  <p className="font-medium">{lead.name}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {lead.property
                      ? `${lead.property.title}, ${lead.property.locality}`
                      : leadTypeLabels[lead.type] ?? lead.type}
                  </p>
                </div>
                <span className="rounded-full bg-secondary px-2 py-1 text-xs font-semibold">
                  {getOwnerLeadStatusLabel(lead.status)}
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

      <section className="grid gap-6 xl:grid-cols-[1fr_0.95fr]">
        <SectionCard
          title="Recent Property Activity"
          description="Recently updated listings and admin review movement."
          action={
            <Link
              href="/owner/properties"
              className="text-sm font-medium text-primary hover:underline"
            >
              View all
            </Link>
          }
        >
          <div className="grid gap-3">
            {dashboard.recentProperties.map((property) => (
              <Link
                key={property.id}
                href={`/owner/properties/${property.id}`}
                className="flex items-center justify-between gap-3 rounded-md border p-3 hover:border-primary/60"
              >
                <div>
                  <p className="font-medium">{property.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {property.locality}, {property.city}
                  </p>
                </div>
                <div className="text-right text-xs text-muted-foreground">
                  <p className="font-semibold text-foreground">{getStatusLabel(property.status)}</p>
                  <p>{formatDate(property.updatedAt)}</p>
                </div>
              </Link>
            ))}
            {dashboard.recentProperties.length === 0 ? (
              <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
                No properties created yet.
              </p>
            ) : null}
          </div>
        </SectionCard>

        <SectionCard title="Quick Actions" description="Common owner actions from Image 6 flow.">
          <div className="grid gap-4 sm:grid-cols-2">
            <QuickActionCard
              href="/owner/properties/new"
              label="Add Property"
              description="Create and submit a new listing for review."
              icon={Plus}
              tone="blue"
            />
            <QuickActionCard
              href="/owner/leads"
              label="View Leads"
              description="Follow up and update lead status."
              icon={UsersRound}
              tone="emerald"
            />
            <QuickActionCard
              href="/owner/bookings"
              label="Schedule Visit"
              description="Track visits and booking requests."
              icon={CalendarCheck}
              tone="amber"
            />
            <QuickActionCard
              href="/owner/subscription"
              label="Subscription"
              description="Review plan, invoices, add-ons, and lead access."
              icon={Crown}
              tone="purple"
            />
          </div>
        </SectionCard>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <SectionCard
          title="Subscription Summary"
          description="Current plan usage and paid feature access."
          action={
            <Link
              href="/owner/subscription"
              className="text-sm font-medium text-primary hover:underline"
            >
              View plan details
            </Link>
          }
        >
          <div className="grid gap-4 rounded-lg border bg-gradient-to-r from-purple-50 to-white p-4 md:grid-cols-[0.9fr_1.1fr]">
            <div>
              <span className="inline-flex rounded-full bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-700">
                Active
              </span>
              <p className="mt-3 text-2xl font-semibold">{ownerPlan} Plan</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {stats.approvedProperties} of {propertyLimit} active property slots used.
              </p>
              <div className="mt-4">
                <ProgressRow
                  label="Property usage"
                  value={stats.approvedProperties}
                  total={propertyLimit}
                  tone="bg-blue-600"
                />
              </div>
            </div>
            <div className="grid gap-2 text-sm">
              <p className="font-semibold">Plan includes</p>
              <p className="text-muted-foreground">
                {dashboard.owner.whatsappLeadAccess
                  ? "WhatsApp lead access enabled"
                  : "WhatsApp lead access locked"}
              </p>
              <p className="text-muted-foreground">
                {dashboard.owner.leadExportAccess
                  ? "Lead export enabled"
                  : "Lead export locked"}
              </p>
              <p className="text-muted-foreground">
                KYC status: {getStatusLabel(dashboard.owner.verificationStatus)}
              </p>
              {dashboard.pendingPlanPayments.length > 0 ? (
                <Link href="/owner/subscription" className="mt-2 inline-flex font-semibold text-primary hover:underline">
                  {dashboard.pendingPlanPayments.length} pending invoice
                  {dashboard.pendingPlanPayments.length === 1 ? "" : "s"}
                </Link>
              ) : null}
            </div>
          </div>
        </SectionCard>

        <SectionCard
          title="Action Needed"
          description="Draft or rejected listings that need owner attention."
          action={
            <span className="rounded-md bg-secondary px-2 py-1 text-xs font-medium">
              {stats.draftProperties + stats.rejectedProperties}
            </span>
          }
        >
          <div className="grid gap-3">
            {dashboard.actionNeededProperties.map((property) => (
              <Link
                key={property.id}
                href={`/owner/properties/${property.id}/edit`}
                className="grid gap-1 rounded-md border p-3 hover:border-primary/60"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium">{property.title}</p>
                  <span className="rounded-md bg-secondary px-2 py-1 text-xs">
                    {getStatusLabel(property.status)}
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
            {dashboard.actionNeededProperties.length === 0 ? (
              <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
                No listing needs action right now.
              </p>
            ) : null}
          </div>
        </SectionCard>
      </section>

      <SectionCard
        title="Property Lead Pivot"
        description="Property-wise lead distribution across important pipeline stages."
        action={
          <Link href="/owner/leads" className="text-sm font-medium text-primary hover:underline">
            Work leads
          </Link>
        }
      >
        {dashboard.propertyLeadPivot.length > 0 ? (
          <div className="overflow-hidden rounded-md border">
            <table className="w-full border-collapse text-sm">
              <thead className="bg-muted text-left">
                <tr>
                  <th className="px-4 py-3 font-medium">Property</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Total leads</th>
                </tr>
              </thead>
              <tbody>
                {dashboard.propertyLeadPivot.map((property) => {
                  const total = getTotal(property.statusCounts);

                  return (
                    <tr key={property.id} className="border-t">
                      <td className="px-4 py-3">
                        <p className="font-medium">{property.title}</p>
                        <p className="text-muted-foreground">{property.locality}</p>
                      </td>
                      <td className="px-4 py-3">{getStatusLabel(property.status)}</td>
                      <td className="px-4 py-3 font-semibold">{total}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
            Property pivot will appear after leads are linked to your listings.
          </p>
        )}
      </SectionCard>
    </div>
  );
}
