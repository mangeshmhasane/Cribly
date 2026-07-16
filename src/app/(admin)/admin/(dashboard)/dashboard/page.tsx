import Link from "next/link";
import {
  Building2,
  CircleAlert,
  ClipboardCheck,
  Gauge,
  ShieldCheck,
  TrendingUp,
  UsersRound,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { getAdminDashboardData } from "@/features/admin/dashboard/queries";
import { adminLeadStatusLabels, leadTypeLabels } from "@/features/admin/leads/admin-lead-status";
import { formatDate } from "@/lib/format";

type StatCardProps = {
  label: string;
  value: number;
  helper: string;
  tone: string;
  Icon: typeof Gauge;
};

function StatCard({ label, value, helper, tone, Icon }: StatCardProps) {
  return (
    <div className="rounded-lg border bg-card p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="mt-2 text-3xl font-semibold">{value}</p>
        </div>
        <span className={`inline-flex h-10 w-10 items-center justify-center rounded-lg ${tone}`}>
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{helper}</p>
    </div>
  );
}

function RatioBar({
  label,
  value,
  total,
  className,
}: {
  label: string;
  value: number;
  total: number;
  className: string;
}) {
  const percent = total > 0 ? Math.round((value / total) * 100) : 0;

  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-muted-foreground">
          {value} ({percent}%)
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-secondary">
        <div className={`h-full rounded-full ${className}`} style={{ width: `${percent}%` }} />
      </div>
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
  const actionCount = stats.pendingProperties + stats.pendingOwners + stats.newLeads;

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader
          eyebrow="CRIBLY command center"
          title="Admin Dashboard"
          description="Control owner approvals, property moderation, and lead flow from one operations view."
        />
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/owners"
            className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Manage owners
          </Link>
          <Link
            href="/admin/properties"
            className="inline-flex h-10 items-center rounded-md border px-4 text-sm font-medium hover:bg-accent"
          >
            Review properties
          </Link>
        </div>
      </div>

      <section className="rounded-lg border bg-gradient-to-br from-slate-950 via-violet-950 to-slate-900 p-5 text-white shadow-sm">
        <div className="grid gap-5 lg:grid-cols-[1fr_280px] lg:items-center">
          <div>
            <p className="text-sm font-medium text-white/70">Today&apos;s control priority</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-normal">
              {actionCount} items need admin attention
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-white/70">
              Prioritize pending owner verification, property reviews, and new lead response before
              expanding inventory.
            </p>
          </div>
          <div className="grid gap-3 rounded-lg bg-white/10 p-4">
            <RatioBar
              label="Property reviews"
              value={stats.pendingProperties}
              total={Math.max(actionCount, 1)}
              className="bg-orange-400"
            />
            <RatioBar
              label="Owner checks"
              value={stats.pendingOwners}
              total={Math.max(actionCount, 1)}
              className="bg-emerald-400"
            />
            <RatioBar
              label="New leads"
              value={stats.newLeads}
              total={Math.max(actionCount, 1)}
              className="bg-sky-400"
            />
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Pending reviews"
          value={stats.pendingProperties}
          helper={`${stats.totalProperties} total properties`}
          Icon={ClipboardCheck}
          tone="bg-orange-50 text-orange-700"
        />
        <StatCard
          label="Live PGs"
          value={stats.approvedProperties}
          helper={`${stats.rejectedProperties} rejected listings`}
          Icon={Building2}
          tone="bg-emerald-50 text-emerald-700"
        />
        <StatCard
          label="New leads"
          value={stats.newLeads}
          helper={`${stats.todayLeads} created today`}
          Icon={TrendingUp}
          tone="bg-sky-50 text-sky-700"
        />
        <StatCard
          label="Unassigned leads"
          value={stats.unassignedLeads}
          helper={`${stats.totalLeads} total leads`}
          Icon={CircleAlert}
          tone="bg-rose-50 text-rose-700"
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <div className="grid gap-4 rounded-lg border bg-card p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">Property pipeline</h2>
              <p className="text-sm text-muted-foreground">
                Approval movement across all property inventory.
              </p>
            </div>
            <ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" />
          </div>
          <RatioBar
            label="Approved"
            value={stats.approvedProperties}
            total={stats.totalProperties}
            className="bg-emerald-500"
          />
          <RatioBar
            label="Pending"
            value={stats.pendingProperties}
            total={stats.totalProperties}
            className="bg-orange-500"
          />
          <RatioBar
            label="Rejected"
            value={stats.rejectedProperties}
            total={stats.totalProperties}
            className="bg-rose-500"
          />
        </div>

        <div className="grid gap-4 rounded-lg border bg-card p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">Owner network</h2>
              <p className="text-sm text-muted-foreground">
                Verification and risk view for the owner base.
              </p>
            </div>
            <UsersRound className="h-5 w-5 text-primary" aria-hidden="true" />
          </div>
          <RatioBar
            label="Verified"
            value={stats.verifiedOwners}
            total={stats.totalOwners}
            className="bg-emerald-500"
          />
          <RatioBar
            label="Pending"
            value={stats.pendingOwners}
            total={stats.totalOwners}
            className="bg-amber-500"
          />
          <RatioBar
            label="Suspended"
            value={stats.suspendedOwners}
            total={stats.totalOwners}
            className="bg-rose-500"
          />
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <div className="grid gap-4 rounded-lg border bg-card p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">Property review queue</h2>
              <p className="text-sm text-muted-foreground">Latest listings waiting for moderation.</p>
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
              <p className="text-sm text-muted-foreground">Latest seeker requests across the platform.</p>
            </div>
            <Link href="/admin/leads" className="text-sm font-medium hover:underline">
              View all
            </Link>
          </div>
          {dashboard.recentLeads.length > 0 ? (
            <div className="grid gap-3">
              {dashboard.recentLeads.map((lead) => (
                <Link key={lead.id} href={`/admin/leads/${lead.id}`} className="rounded-md border p-3 hover:border-primary/60">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium">{lead.name}</p>
                    <span className="rounded-md bg-secondary px-2 py-1 text-xs">
                      {adminLeadStatusLabels[lead.status] ?? lead.status}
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
                </Link>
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
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Recent owners</h2>
            <p className="text-sm text-muted-foreground">Recently updated owner profiles and listing activity.</p>
          </div>
          <Link href="/admin/owners" className="text-sm font-medium hover:underline">
            Manage owners
          </Link>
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
                      <p className="text-muted-foreground">{owner.contactPhone ?? "Phone not listed"}</p>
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
