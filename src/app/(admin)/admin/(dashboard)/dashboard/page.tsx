import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { getAdminDashboardData } from "@/features/admin/dashboard/queries";
import { adminLeadStatusLabels, leadTypeLabels } from "@/features/admin/leads/admin-lead-status";
import { formatDate } from "@/lib/format";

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

function getOwnerName(owner: {
  displayName: string | null;
  businessName: string | null;
  contactName?: string | null;
}) {
  return owner.businessName ?? owner.displayName ?? owner.contactName ?? "Owner";
}

function formatStatus(status: string) {
  return status.replaceAll("_", " ");
}

export default async function AdminDashboardPage() {
  const dashboard = await getAdminDashboardData();

  if (!dashboard) {
    return (
      <PageHeader
        eyebrow="Admin dashboard"
        title="Dashboard"
        description="No active admin user is available for this session."
      />
    );
  }

  const { stats } = dashboard;

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader
          eyebrow="Admin dashboard"
          title="Dashboard"
          description="Monitor moderation queues, lead volume, and owner activity."
        />
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/properties"
            className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Review properties
          </Link>
          <Link
            href="/admin/leads"
            className="inline-flex h-10 items-center rounded-md border px-4 text-sm font-medium hover:bg-accent"
          >
            View leads
          </Link>
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Pending reviews"
          value={stats.pendingProperties}
          helper={`${stats.totalProperties} total properties`}
        />
        <StatCard
          label="Live PGs"
          value={stats.approvedProperties}
          helper={`${stats.rejectedProperties} rejected listings`}
        />
        <StatCard
          label="New leads"
          value={stats.newLeads}
          helper={`${stats.todayLeads} created today`}
        />
        <StatCard
          label="Unassigned leads"
          value={stats.unassignedLeads}
          helper={`${stats.totalLeads} total leads`}
        />
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Owners"
          value={stats.totalOwners}
          helper={`${stats.verifiedOwners} verified owners`}
        />
        <StatCard
          label="Owner KYC pending"
          value={stats.pendingOwners}
          helper="Pending or under review"
        />
        <StatCard
          label="Suspended owners"
          value={stats.suspendedOwners}
          helper="Needs admin follow-up"
        />
        <StatCard
          label="Rejected properties"
          value={stats.rejectedProperties}
          helper="Corrections requested"
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <div className="grid gap-4 rounded-lg border bg-card p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">Property review queue</h2>
              <p className="text-sm text-muted-foreground">
                Latest listings waiting for moderation.
              </p>
            </div>
            <Link href="/admin/properties" className="text-sm font-medium hover:underline">
              View all
            </Link>
          </div>
          {dashboard.pendingReviewProperties.length > 0 ? (
            <div className="grid gap-3">
              {dashboard.pendingReviewProperties.map((property) => (
                <Link
                  key={property.id}
                  href={`/admin/properties/${property.id}`}
                  className="grid gap-1 rounded-md border p-3 hover:border-primary/60"
                >
                  <p className="font-medium">{property.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {property.locality}, {property.city}
                  </p>
                  <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
                    <span>{getOwnerName(property.owner)}</span>
                    <span>{formatDate(property.updatedAt)}</span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
              No properties are waiting for review.
            </p>
          )}
        </div>

        <div className="grid gap-4 rounded-lg border bg-card p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">Recent leads</h2>
              <p className="text-sm text-muted-foreground">
                Latest seeker requests across the platform.
              </p>
            </div>
            <Link href="/admin/leads" className="text-sm font-medium hover:underline">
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
                      {adminLeadStatusLabels[
                        lead.status as keyof typeof adminLeadStatusLabels
                      ] ?? lead.status}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{lead.phone}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {lead.property
                      ? `${lead.property.title}, ${lead.property.locality}`
                      : leadTypeLabels[lead.type] ?? lead.type}
                  </p>
                  <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
                    <span>{lead.owner ? getOwnerName(lead.owner) : "Unassigned"}</span>
                    <span>{formatDate(lead.createdAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
              No leads found.
            </p>
          )}
        </div>
      </section>

      <section className="grid gap-4 rounded-lg border bg-card p-4">
        <div>
          <h2 className="text-lg font-semibold">Recent owners</h2>
          <p className="text-sm text-muted-foreground">
            Recently updated owner profiles and their listing activity.
          </p>
        </div>
        {dashboard.recentOwners.length > 0 ? (
          <div className="overflow-hidden rounded-md border">
            <table className="w-full border-collapse text-sm">
              <thead className="bg-muted text-left">
                <tr>
                  <th className="px-4 py-3 font-medium">Owner</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Properties</th>
                  <th className="px-4 py-3 font-medium">Leads</th>
                  <th className="px-4 py-3 font-medium">Updated</th>
                </tr>
              </thead>
              <tbody>
                {dashboard.recentOwners.map((owner) => (
                  <tr key={owner.id} className="border-t">
                    <td className="px-4 py-3">
                      <p className="font-medium">{getOwnerName(owner)}</p>
                      <p className="text-muted-foreground">
                        {owner.contactPhone ?? "Phone not listed"}
                      </p>
                    </td>
                    <td className="px-4 py-3">{formatStatus(owner.verificationStatus)}</td>
                    <td className="px-4 py-3">{owner._count.properties}</td>
                    <td className="px-4 py-3">{owner._count.leads}</td>
                    <td className="px-4 py-3">{formatDate(owner.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
            No owners found.
          </p>
        )}
      </section>
    </div>
  );
}
