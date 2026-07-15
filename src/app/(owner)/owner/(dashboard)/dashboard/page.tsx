import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { getOwnerDashboardData } from "@/features/owner/dashboard/queries";
import {
  leadTypeLabels,
  ownerLeadStatusLabels,
} from "@/features/owner/leads/lead-status";
import { formatDate, formatInr } from "@/lib/format";

type StatCardProps = {
  label: string;
  value: number;
  helper: string;
};

function StatCard({ label, value, helper }: StatCardProps) {
  return (
    <div className="rounded-lg border bg-card p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 text-3xl font-semibold">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{helper}</p>
    </div>
  );
}

function getStatusLabel(status: string) {
  return status.replaceAll("_", " ");
}

export default async function OwnerDashboardPage() {
  const dashboard = await getOwnerDashboardData();

  if (!dashboard) {
    return (
      <PageHeader
        eyebrow="Owner dashboard"
        title="Dashboard"
        description="No owner profile is available for this session."
      />
    );
  }

  const { stats } = dashboard;

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader
          eyebrow="Owner dashboard"
          title="Dashboard"
          description="Track listings, review status, and new lead activity from one place."
        />
        <div className="flex flex-wrap gap-2">
          <Link
            href="/owner/properties/new"
            className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Add property
          </Link>
          <Link
            href="/owner/leads"
            className="inline-flex h-10 items-center rounded-md border px-4 text-sm font-medium hover:bg-accent"
          >
            View leads
          </Link>
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Live properties"
          value={stats.approvedProperties}
          helper={`${stats.totalProperties} total listings`}
        />
        <StatCard
          label="Under review"
          value={stats.pendingProperties}
          helper="Waiting for admin approval"
        />
        <StatCard
          label="New leads"
          value={stats.newLeads}
          helper={`${stats.totalLeads} total inquiries`}
        />
        <StatCard
          label="Visits scheduled"
          value={stats.visitScheduledLeads}
          helper={`${stats.contactedLeads} contacted leads`}
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <div className="grid gap-4 rounded-lg border bg-card p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">Action needed</h2>
              <p className="text-sm text-muted-foreground">
                Draft or rejected listings that need owner attention.
              </p>
            </div>
            <span className="rounded-md bg-secondary px-2 py-1 text-xs font-medium">
              {stats.draftProperties + stats.rejectedProperties}
            </span>
          </div>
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
        </div>

        <div className="grid gap-4 rounded-lg border bg-card p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">Recent leads</h2>
              <p className="text-sm text-muted-foreground">
                Latest seeker activity across your listings.
              </p>
            </div>
            <Link href="/owner/leads" className="text-sm font-medium hover:underline">
              View all
            </Link>
          </div>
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
        </div>
      </section>

      <section className="grid gap-4 rounded-lg border bg-card p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Latest properties</h2>
            <p className="text-sm text-muted-foreground">
              Recently updated listings and their current supply status.
            </p>
          </div>
          <Link href="/owner/properties" className="text-sm font-medium hover:underline">
            Manage
          </Link>
        </div>
        {dashboard.recentProperties.length > 0 ? (
          <div className="overflow-hidden rounded-md border">
            <table className="w-full border-collapse text-sm">
              <thead className="bg-muted text-left">
                <tr>
                  <th className="px-4 py-3 font-medium">Property</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Rent</th>
                  <th className="px-4 py-3 font-medium">Beds</th>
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
                      {property.availableBeds ?? "Not listed"}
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
      </section>
    </div>
  );
}
