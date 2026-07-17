import Link from "next/link";
import {
  Building2,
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
  const typeTotal = getTotal(dashboard.leadTypeCounts);
  const pivotStatuses = ["NEW", "CONTACTED", "VISIT_SCHEDULED", "BOOKED", "CONVERTED", "LOST"];
  const ownerName =
    dashboard.owner.businessName ??
    dashboard.owner.displayName ??
    dashboard.owner.contactName ??
    "Owner";

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="Owner command center"
        title={`Welcome back, ${ownerName}`}
        description="Track listings, approval status, lead activity, visits, and package usage from one business dashboard."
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
      >
        <div className="grid gap-4 rounded-lg bg-white p-4 text-slate-950 md:grid-cols-3">
          <ProgressRow
            label="Active listings"
            value={stats.approvedProperties}
            total={Math.max(stats.totalProperties, 1)}
            tone="bg-emerald-500"
          />
          <ProgressRow
            label="Fresh leads"
            value={stats.newLeads}
            total={Math.max(stats.totalLeads, 1)}
            tone="bg-blue-600"
          />
          <ProgressRow
            label="Visit pipeline"
            value={stats.visitScheduledLeads}
            total={Math.max(stats.totalLeads, 1)}
            tone="bg-purple-500"
          />
        </div>
      </CommandHero>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Live properties"
          value={stats.approvedProperties}
          helper={`${stats.totalProperties} total listings`}
          icon={Home}
          tone="blue"
        />
        <MetricCard
          label="Under review"
          value={stats.pendingProperties}
          helper="Waiting for admin approval"
          icon={Building2}
          tone="amber"
        />
        <MetricCard
          label="New leads"
          value={stats.newLeads}
          helper={`${stats.totalLeads} total inquiries`}
          icon={UsersRound}
          tone="emerald"
        />
        <MetricCard
          label="Visits scheduled"
          value={stats.visitScheduledLeads}
          helper={`${stats.contactedLeads} contacted leads`}
          icon={CalendarCheck}
          tone="purple"
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <SectionCard
          title="Lead pipeline"
          description="Visual status split for all leads received by your properties."
        >
          {dashboard.leadStatusCounts.length > 0 ? (
            <div className="grid gap-4">
              {dashboard.leadStatusCounts.map((row, index) => (
                <ProgressRow
                  key={row.status}
                  label={getOwnerLeadStatusLabel(row.status)}
                  value={row.count}
                  total={statusTotal}
                  tone={index % 2 === 0 ? "bg-primary" : "bg-orange-500"}
                />
              ))}
            </div>
          ) : (
            <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
              Lead pipeline will appear after inquiries start coming in.
            </p>
          )}
        </SectionCard>

        <SectionCard
          title="Lead source mix"
          description="Type-wise split of inquiries, callbacks, requests, and visits."
        >
          {dashboard.leadTypeCounts.length > 0 ? (
            <div className="grid gap-4">
              {dashboard.leadTypeCounts.map((row, index) => (
                <ProgressRow
                  key={row.type}
                  label={leadTypeLabels[row.type] ?? row.type}
                  value={row.count}
                  total={typeTotal}
                  tone={index % 2 === 0 ? "bg-emerald-500" : "bg-violet-500"}
                />
              ))}
            </div>
          ) : (
            <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
              Lead source chart will appear once leads are created.
            </p>
          )}
        </SectionCard>
      </section>

      <SectionCard
        title="Property lead pivot"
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
                  {pivotStatuses.map((status) => (
                    <th key={status} className="px-4 py-3 font-medium">
                      {getOwnerLeadStatusLabel(status)}
                    </th>
                  ))}
                  <th className="px-4 py-3 font-medium">Total</th>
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
                      {pivotStatuses.map((status) => (
                        <td key={status} className="px-4 py-3">
                          {property.statusCounts.find((row) => row.status === status)?.count ?? 0}
                        </td>
                      ))}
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

      <section className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <SectionCard
          title="Action needed"
          description="Draft or rejected listings that need owner attention."
          action={
            <span className="rounded-md bg-secondary px-2 py-1 text-xs font-medium">
              {stats.draftProperties + stats.rejectedProperties}
            </span>
          }
        >
          {dashboard.actionNeededProperties.length > 0 ? (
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
            </div>
          ) : (
            <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
              No listing needs action right now.
            </p>
          )}
        </SectionCard>

        <SectionCard
          title="Recent leads"
          description="Latest seeker activity across your listings."
          action={
            <Link href="/owner/leads" className="text-sm font-medium text-primary hover:underline">
              View all
            </Link>
          }
        >
          {dashboard.recentLeads.length > 0 ? (
            <div className="grid gap-3">
              {dashboard.recentLeads.map((lead) => (
                <div key={lead.id} className="rounded-md border p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium">{lead.name}</p>
                    <span className="rounded-md bg-secondary px-2 py-1 text-xs">
                      {ownerLeadStatusLabels[
                        lead.status as keyof typeof ownerLeadStatusLabels
                      ] ?? lead.status}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{lead.phone}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {lead.property
                      ? `${lead.property.title}, ${lead.property.locality}`
                      : leadTypeLabels[lead.type] ?? lead.type}
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {formatDate(lead.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
              No leads yet.
            </p>
          )}
        </SectionCard>
      </section>

      <SectionCard
        title="Latest properties"
        description="Recently updated listings and their current supply status."
        action={
          <Link href="/owner/properties" className="text-sm font-medium text-primary hover:underline">
            Manage
          </Link>
        }
      >
        {dashboard.recentProperties.length > 0 ? (
          <div className="overflow-hidden rounded-md border">
            <table className="w-full border-collapse text-sm">
              <thead className="bg-muted text-left">
                <tr>
                  <th className="px-4 py-3 font-medium">Property</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Rent</th>
                  <th className="px-4 py-3 font-medium">Availability</th>
                  <th className="px-4 py-3 font-medium">Updated</th>
                </tr>
              </thead>
              <tbody>
                {dashboard.recentProperties.map((property) => (
                  <tr key={property.id} className="border-t">
                    <td className="px-4 py-3">
                      <p className="font-medium">{property.title}</p>
                      <p className="text-muted-foreground">
                        {property.locality}, {property.city}
                      </p>
                    </td>
                    <td className="px-4 py-3">{getStatusLabel(property.status)}</td>
                    <td className="px-4 py-3">
                      {property.minPriceNumber !== null
                        ? formatInr(property.minPriceNumber)
                        : "Not listed"}
                    </td>
                    <td className="px-4 py-3">
                      {property.availableBeds !== null
                        ? `${property.availableBeds} rooms / slots`
                        : "Not listed"}
                    </td>
                    <td className="px-4 py-3">{formatDate(property.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
            No properties created yet.
          </p>
        )}
      </SectionCard>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <QuickActionCard
          href="/owner/properties/new"
          label="Add property"
          description="Create and submit a new CRIBLY listing for admin review."
          icon={Plus}
          tone="blue"
        />
        <QuickActionCard
          href="/owner/leads"
          label="Work leads"
          description="Update lead status, add notes, and schedule follow-ups."
          icon={UsersRound}
          tone="emerald"
        />
        <QuickActionCard
          href="/owner/packages"
          label="Upgrade plan"
          description="Request higher property limits and paid lead features."
          icon={Crown}
          tone="purple"
        />
        <QuickActionCard
          href="/owner/profile"
          label="Profile & KYC"
          description="Upload documents and monitor verification progress."
          icon={IndianRupee}
          tone="amber"
        />
      </section>
    </div>
  );
}
