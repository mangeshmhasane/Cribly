import Link from "next/link";
import {
  Building2,
  CircleAlert,
  ClipboardCheck,
  CreditCard,
  IndianRupee,
  Megaphone,
  PackageCheck,
  ShieldCheck,
  TrendingUp,
  UsersRound,
} from "lucide-react";
import {
  CommandHero,
  DonutMetric,
  MiniBarChart,
  MetricCard,
  ProgressRow,
  QuickActionCard,
  SectionCard,
} from "@/features/admin/components/command-center";
import { getAdminDashboardData } from "@/features/admin/dashboard/queries";
import { adminLeadStatusLabels, leadTypeLabels } from "@/features/admin/leads/admin-lead-status";
import { formatDate, formatInr } from "@/lib/format";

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
  const { stats } = dashboard;
  const actionCount = stats.pendingProperties + stats.pendingOwners + stats.newLeads;
  const activeOwnerBase = stats.verifiedOwners + stats.pendingOwners + stats.suspendedOwners;

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="CRIBLY command center"
        title="Admin Dashboard"
        description="Control owner approvals, property moderation, and lead flow from one operations view."
        actions={
          <>
            <Link
              href="/admin/owners"
              className="inline-flex h-10 items-center rounded-md bg-white px-4 text-sm font-semibold text-slate-950 hover:bg-white/90"
            >
              Manage owners
            </Link>
            <Link
              href="/admin/properties"
              className="inline-flex h-10 items-center rounded-md border border-white/20 px-4 text-sm font-semibold text-white hover:bg-white/10"
            >
              Review properties
            </Link>
          </>
        }
      >
        <div className="grid gap-5 lg:grid-cols-[1fr_320px] lg:items-center">
          <div className="rounded-lg bg-white/10 p-4">
            <p className="text-sm font-medium text-white/70">Today&apos;s control priority</p>
            <p className="mt-2 text-3xl font-semibold tracking-normal">
              {actionCount} items need admin attention
            </p>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-white/70">
              Prioritize pending owner verification, property reviews, and new lead response before
              expanding inventory.
            </p>
          </div>
          <div className="grid gap-3 rounded-lg bg-white p-4 text-slate-950">
            <ProgressRow
              label="Property reviews"
              value={stats.pendingProperties}
              total={Math.max(actionCount, 1)}
              tone="bg-orange-500"
            />
            <ProgressRow
              label="Owner checks"
              value={stats.pendingOwners}
              total={Math.max(actionCount, 1)}
              tone="bg-emerald-500"
            />
            <ProgressRow
              label="New leads"
              value={stats.newLeads}
              total={Math.max(actionCount, 1)}
              tone="bg-blue-600"
            />
          </div>
        </div>
      </CommandHero>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Pending reviews"
          value={stats.pendingProperties}
          helper={`${stats.totalProperties} total properties`}
          icon={ClipboardCheck}
          tone="amber"
        />
        <MetricCard
          label="Live PGs"
          value={stats.approvedProperties}
          helper={`${stats.rejectedProperties} rejected listings`}
          icon={Building2}
          tone="emerald"
        />
        <MetricCard
          label="New leads"
          value={stats.newLeads}
          helper={`${stats.todayLeads} created today`}
          icon={TrendingUp}
          tone="blue"
        />
        <MetricCard
          label="Unassigned leads"
          value={stats.unassignedLeads}
          helper={`${stats.totalLeads} total leads`}
          icon={CircleAlert}
          tone="rose"
        />
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Pending invoices"
          value={stats.pendingPlanPayments}
          helper={formatInr(stats.pendingPlanPaymentAmount)}
          icon={CreditCard}
          tone={stats.pendingPlanPayments > 0 ? "amber" : "slate"}
        />
        <MetricCard
          label="Expiring plans"
          value={stats.expiringPaidOwners}
          helper="Next 15 days"
          icon={PackageCheck}
          tone={stats.expiringPaidOwners > 0 ? "amber" : "emerald"}
        />
        <MetricCard
          label="Expired paid plans"
          value={stats.expiredPaidOwners}
          helper="Renewal follow-up"
          icon={CircleAlert}
          tone={stats.expiredPaidOwners > 0 ? "rose" : "slate"}
        />
        <MetricCard
          label="Upgrade targets"
          value={stats.freeOwners + stats.starterOwners}
          helper={`${stats.freeOwners} free, ${stats.starterOwners} starter`}
          icon={IndianRupee}
          tone="blue"
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <SectionCard
          title="Operations health"
          description="Fast visual snapshot of listing quality and owner verification."
          action={<ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" />}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <DonutMetric
              label="Approved inventory"
              value={stats.approvedProperties}
              total={stats.totalProperties}
              tone="emerald"
              helper="Live listings visible to users"
            />
            <DonutMetric
              label="Verified owners"
              value={stats.verifiedOwners}
              total={activeOwnerBase}
              tone="blue"
              helper="Owner profiles ready for growth"
            />
          </div>
        </SectionCard>

        <SectionCard
          title="Admin workload"
          description="Where the team should focus before launch checks."
          action={<UsersRound className="h-5 w-5 text-primary" aria-hidden="true" />}
        >
          <MiniBarChart
            items={[
              { label: "Property reviews", value: stats.pendingProperties, tone: "bg-orange-500" },
              { label: "Owner checks", value: stats.pendingOwners, tone: "bg-emerald-500" },
              { label: "New leads", value: stats.newLeads, tone: "bg-blue-600" },
              { label: "Unassigned leads", value: stats.unassignedLeads, tone: "bg-rose-500" },
            ]}
          />
        </SectionCard>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <SectionCard
          title="Property pipeline"
          description="Approval movement across all property inventory."
          action={<ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" />}
        >
          <div className="grid gap-4">
            <ProgressRow
              label="Approved"
              value={stats.approvedProperties}
              total={stats.totalProperties}
              tone="bg-emerald-500"
            />
            <ProgressRow
              label="Pending"
              value={stats.pendingProperties}
              total={stats.totalProperties}
              tone="bg-orange-500"
            />
            <ProgressRow
              label="Rejected"
              value={stats.rejectedProperties}
              total={stats.totalProperties}
              tone="bg-rose-500"
            />
          </div>
        </SectionCard>

        <SectionCard
          title="Revenue operations"
          description="Subscription actions that can directly affect platform revenue."
          action={<IndianRupee className="h-5 w-5 text-primary" aria-hidden="true" />}
        >
          <MiniBarChart
            items={[
              { label: "Pending invoices", value: stats.pendingPlanPayments, tone: "bg-amber-500" },
              { label: "Expiring plans", value: stats.expiringPaidOwners, tone: "bg-blue-600" },
              { label: "Expired paid plans", value: stats.expiredPaidOwners, tone: "bg-rose-500" },
              { label: "Upgrade targets", value: stats.freeOwners + stats.starterOwners, tone: "bg-emerald-500" },
            ]}
          />
        </SectionCard>
      </section>

      <SectionCard
        title="Billing notification queue"
        description="Owners who need payment reminders, renewal warnings, or upgrade nudges."
        action={
          <Link href="/admin/payments" className="text-sm font-medium text-primary hover:underline">
            Open payment desk
          </Link>
        }
      >
        {dashboard.billingNotificationOwners.length > 0 ? (
          <div className="grid gap-3 md:grid-cols-2">
            {dashboard.billingNotificationOwners.slice(0, 8).map((owner) => (
              <Link
                key={owner.id}
                href={`/admin/owners/${owner.id}`}
                className={`rounded-lg border p-4 transition-colors hover:border-primary/60 ${
                  owner.topNotification?.tone === "rose"
                    ? "border-rose-200 bg-rose-50 text-rose-950"
                    : owner.topNotification?.tone === "amber"
                      ? "border-amber-200 bg-amber-50 text-amber-950"
                      : "border-blue-200 bg-blue-50 text-blue-950"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{owner.ownerName}</p>
                    <p className="mt-1 text-sm opacity-80">
                      {owner.contactPhone ?? owner.contactEmail ?? "No contact"}
                    </p>
                  </div>
                  <span className="rounded-full bg-white/70 px-2 py-1 text-xs font-semibold">
                    {owner.plan}
                  </span>
                </div>
                {owner.topNotification ? (
                  <div className="mt-3">
                    <p className="text-sm font-semibold">{owner.topNotification.title}</p>
                    <p className="mt-1 text-sm opacity-80">{owner.topNotification.message}</p>
                  </div>
                ) : null}
                {owner.pendingPaymentAmount > 0 ? (
                  <p className="mt-3 text-sm font-semibold">
                    Pending value: {formatInr(owner.pendingPaymentAmount)}
                  </p>
                ) : null}
              </Link>
            ))}
          </div>
        ) : (
          <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
            No owner billing notifications need follow-up right now.
          </p>
        )}
      </SectionCard>

      <section className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <SectionCard
          title="Property review queue"
          description="Latest listings waiting for moderation."
          action={
            <Link href="/admin/properties" className="text-sm font-medium text-primary hover:underline">
              View all
            </Link>
          }
        >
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
        </SectionCard>

        <SectionCard
          title="Recent leads"
          description="Latest seeker requests across the platform."
          action={
            <Link href="/admin/leads" className="text-sm font-medium text-primary hover:underline">
              View all
            </Link>
          }
        >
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
        </SectionCard>
      </section>

      <SectionCard
        title="Recent owners"
        description="Recently updated owner profiles and listing activity."
        action={
          <Link href="/admin/owners" className="text-sm font-medium text-primary hover:underline">
            Manage owners
          </Link>
        }
      >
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
      </SectionCard>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <QuickActionCard
          href="/admin/properties/new"
          label="Add property"
          description="Create a listing from admin side when an owner needs help."
          icon={Building2}
          tone="blue"
        />
        <QuickActionCard
          href="/admin/modules/kyc"
          label="Verification queue"
          description="Review KYC, duplicate risk, and pending owner checks."
          icon={ShieldCheck}
          tone="emerald"
        />
        <QuickActionCard
          href="/admin/owners/package-requests"
          label="Manage packages"
          description="Approve package requests and control plan entitlements."
          icon={PackageCheck}
          tone="purple"
        />
        <QuickActionCard
          href="/admin/payments"
          label="Payment desk"
          description="Track invoices, confirmations, renewals, and revenue operations."
          icon={CreditCard}
          tone="emerald"
        />
        <QuickActionCard
          href="/admin/modules/content"
          label="CMS controls"
          description="Prepare banners, city content, and platform announcements."
          icon={Megaphone}
          tone="amber"
        />
      </section>
    </div>
  );
}
