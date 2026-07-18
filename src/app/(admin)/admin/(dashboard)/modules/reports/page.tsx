import Link from "next/link";
import {
  Activity,
  Building2,
  CircleAlert,
  IndianRupee,
  LineChart,
  PackageCheck,
  ShieldAlert,
  TrendingUp,
  UsersRound,
} from "lucide-react";
import {
  CommandHero,
  MetricCard,
  ProgressRow,
  SectionCard,
} from "@/features/admin/components/command-center";
import { adminLeadStatusLabels, leadTypeLabels } from "@/features/admin/leads/admin-lead-status";
import { ownerPlanLabels, ownerVerificationStatusLabels } from "@/features/admin/owners/owner-labels";
import { adminPropertyStatusLabels } from "@/features/admin/properties/admin-property-labels";
import { getAdminReportsData } from "@/features/admin/reports/queries";
import { billingCycleLabels } from "@/features/owner/packages/package-plans";
import { formatDate, formatInr } from "@/lib/format";

function ownerName(owner: {
  businessName: string | null;
  displayName: string | null;
  contactName: string | null;
}) {
  return owner.businessName ?? owner.displayName ?? owner.contactName ?? "Owner";
}

function maxCount(rows: Array<{ count: number }>) {
  return Math.max(...rows.map((row) => row.count), 1);
}

function barWidth(value: number, total: number) {
  return `${Math.min(100, Math.round((value / Math.max(total, 1)) * 100))}%`;
}

export default async function AdminReportsPage() {
  const data = await getAdminReportsData();
  const leadFunnelTotal = Math.max(data.stats.totalLeads, 1);

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="Reports and revenue"
        title="Platform Reports"
        description="Monitor CRIBLY performance across users, owners, paid packages, renewals, discounts, supply, leads, and risk signals."
      >
        <div className="grid gap-4 rounded-lg bg-white p-4 text-slate-950 md:grid-cols-3">
          <ProgressRow
            label="Approved inventory"
            value={data.stats.approvedProperties}
            total={Math.max(data.stats.totalProperties, 1)}
            tone="bg-emerald-500"
          />
          <ProgressRow
            label="Lead conversion"
            value={data.stats.convertedLeads}
            total={leadFunnelTotal}
            tone="bg-blue-600"
          />
          <ProgressRow
            label="Paid owner adoption"
            value={data.stats.paidOwners}
            total={Math.max(data.stats.totalOwners, 1)}
            tone="bg-purple-500"
          />
        </div>
      </CommandHero>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
        <MetricCard label="Users" value={data.stats.users} helper="Total platform users" icon={UsersRound} tone="blue" />
        <MetricCard label="Owners" value={data.stats.totalOwners} helper={`${data.stats.paidOwners} paid owners`} icon={Building2} tone="purple" />
        <MetricCard label="Properties" value={data.stats.totalProperties} helper={`${data.stats.pendingProperties} pending`} icon={PackageCheck} tone="emerald" />
        <MetricCard label="Leads" value={data.stats.totalLeads} helper={`${data.stats.newLeads} new`} icon={TrendingUp} tone="blue" />
        <MetricCard label="MRR estimate" value={formatInr(data.stats.monthlyRevenue)} helper="From active owner plans" icon={IndianRupee} tone="emerald" />
        <MetricCard
          label="Renewal risk"
          value={data.stats.expiringSoonCount + data.stats.expiredSubscriptionCount}
          helper={`${data.stats.expiringSoonCount} expiring, ${data.stats.expiredSubscriptionCount} expired`}
          icon={CircleAlert}
          tone="amber"
        />
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Approved package revenue"
          value={formatInr(data.stats.approvedPackageRevenue)}
          helper={`${data.stats.approvedPackageCount} approved payments`}
          icon={IndianRupee}
          tone="emerald"
        />
        <MetricCard
          label="Base package value"
          value={formatInr(data.stats.approvedPackageBaseValue)}
          helper="Before discounts"
          icon={PackageCheck}
          tone="blue"
        />
        <MetricCard
          label="Discounts approved"
          value={formatInr(data.stats.approvedPackageDiscounts)}
          helper="Admin-controlled offers"
          icon={TrendingUp}
          tone="purple"
        />
        <MetricCard
          label="KYC risk owners"
          value={data.riskOwners.length}
          helper="Document or verification action"
          icon={ShieldAlert}
          tone="rose"
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <SectionCard
          title="Plan Revenue Matrix"
          description="Current package value by owner plan, including base value, discount, and net amount."
          action={<LineChart className="h-5 w-5 text-primary" aria-hidden="true" />}
        >
          <div className="grid gap-4">
            {data.ownerRevenueByPlan.map((row) => (
              <div key={row.plan} className="grid gap-2">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-medium">{ownerPlanLabels[row.plan]}</span>
                  <span className="text-muted-foreground">
                    {row.count} owners - {formatInr(row.finalAmount)}
                  </span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full bg-blue-600"
                    style={{ width: barWidth(row.finalAmount, data.stats.approvedPackageRevenue) }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Base {formatInr(row.baseAmount)} - discount {formatInr(row.discountAmount)}
                </p>
              </div>
            ))}
            {data.ownerRevenueByPlan.length === 0 ? (
              <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
                Paid plan revenue will appear after package approvals.
              </p>
            ) : null}
          </div>
        </SectionCard>

        <SectionCard title="Billing Cycle Mix" description="Paid owner distribution by renewal period.">
          <div className="grid gap-3">
            {data.ownersByBillingCycle.map((row) => (
              <ProgressRow
                key={row.billingCycle}
                label={billingCycleLabels[row.billingCycle]}
                value={row.count}
                total={Math.max(data.stats.paidOwners, 1)}
                tone="bg-purple-500"
              />
            ))}
            {data.ownersByBillingCycle.length === 0 ? (
              <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
                Billing-cycle split will appear after paid owners are active.
              </p>
            ) : null}
          </div>
        </SectionCard>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <SectionCard title="Renewal Watchlist" description="Paid owners whose plan is expiring in the next 15 days.">
          <div className="grid gap-3">
            {data.expiringSubscriptions.map((owner) => (
              <Link
                key={owner.id}
                href={`/admin/owners/${owner.id}`}
                className="flex items-center justify-between gap-3 rounded-lg border p-3 hover:border-primary/60"
              >
                <div>
                  <p className="font-semibold">{owner.ownerName}</p>
                  <p className="text-sm text-muted-foreground">
                    {ownerPlanLabels[owner.plan]} - {formatInr(owner.planFinalAmount)}
                  </p>
                </div>
                <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                  {owner.planExpiresAt ? formatDate(owner.planExpiresAt) : "No expiry"}
                </span>
              </Link>
            ))}
            {data.expiringSubscriptions.length === 0 ? (
              <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
                No paid subscription is expiring in the next 15 days.
              </p>
            ) : null}
          </div>
        </SectionCard>

        <SectionCard title="Expired Subscriptions" description="Paid owners who need renewal follow-up.">
          <div className="grid gap-3">
            {data.expiredSubscriptions.map((owner) => (
              <Link
                key={owner.id}
                href={`/admin/owners/${owner.id}`}
                className="flex items-center justify-between gap-3 rounded-lg border p-3 hover:border-primary/60"
              >
                <div>
                  <p className="font-semibold">{owner.ownerName}</p>
                  <p className="text-sm text-muted-foreground">
                    {ownerPlanLabels[owner.plan]} - {formatInr(owner.planFinalAmount)}
                  </p>
                </div>
                <span className="rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700">
                  {owner.planExpiresAt ? formatDate(owner.planExpiresAt) : "No expiry"}
                </span>
              </Link>
            ))}
            {data.expiredSubscriptions.length === 0 ? (
              <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
                No expired paid subscriptions right now.
              </p>
            ) : null}
          </div>
        </SectionCard>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <SectionCard title="Discount History" description="Recent owner discounts and offer reasons.">
          <div className="overflow-hidden rounded-md border">
            <table className="w-full border-collapse text-sm">
              <thead className="bg-muted text-left">
                <tr>
                  <th className="px-4 py-3 font-medium">Owner</th>
                  <th className="px-4 py-3 font-medium">Plan</th>
                  <th className="px-4 py-3 font-medium">Discount</th>
                  <th className="px-4 py-3 font-medium">Final</th>
                </tr>
              </thead>
              <tbody>
                {data.discountHistory.map((request) => (
                  <tr key={request.id} className="border-t">
                    <td className="px-4 py-3">
                      <Link href={`/admin/owners/${request.owner.id}`} className="font-medium hover:underline">
                        {request.ownerName}
                      </Link>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {request.discountNote ?? "No note"}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      {ownerPlanLabels[request.requestedPlan]}
                      <p className="mt-1 text-xs text-muted-foreground">
                        {billingCycleLabels[request.billingCycle]}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      {formatInr(request.discountAmount ?? 0)}
                      <p className="mt-1 text-xs text-muted-foreground">
                        {request.discountType === "PERCENT"
                          ? `${request.discountValue}%`
                          : request.discountType === "FIXED"
                            ? "Fixed"
                            : "None"}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      {formatInr(request.finalAmount ?? request.baseAmount ?? 0)}
                    </td>
                  </tr>
                ))}
                {data.discountHistory.length === 0 ? (
                  <tr>
                    <td className="px-4 py-4 text-sm text-muted-foreground" colSpan={4}>
                      Discount approvals will appear here.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </SectionCard>

        <SectionCard title="Lead Conversion Funnel" description="Lead status distribution across platform demand.">
          <div className="grid gap-3">
            {data.leadsByStatus.map((row) => (
              <ProgressRow
                key={row.status}
                label={adminLeadStatusLabels[row.status] ?? row.status}
                value={row.count}
                total={leadFunnelTotal}
                tone={row.status === "CONVERTED" ? "bg-emerald-500" : "bg-blue-600"}
              />
            ))}
          </div>
        </SectionCard>
      </section>

      <section className="grid gap-6 xl:grid-cols-3">
        <SectionCard title="Top Cities By Listings" description="Inventory spread by operating city.">
          <div className="grid gap-3">
            {data.propertiesByCity.map((row) => (
              <ProgressRow
                key={row.city}
                label={row.city}
                value={row.count}
                total={maxCount(data.propertiesByCity)}
                tone="bg-blue-600"
              />
            ))}
          </div>
        </SectionCard>

        <SectionCard title="Listing Status Mix" description="Property approval and quality status.">
          <div className="grid gap-3">
            {data.propertiesByStatus.map((row) => (
              <ProgressRow
                key={row.status}
                label={adminPropertyStatusLabels[row.status] ?? row.status}
                value={row.count}
                total={Math.max(data.stats.totalProperties, 1)}
                tone={row.status === "APPROVED" ? "bg-emerald-500" : "bg-amber-500"}
              />
            ))}
          </div>
        </SectionCard>

        <SectionCard title="Lead Type Mix" description="Demand source and seeker intent split.">
          <div className="grid gap-3">
            {data.leadsByType.map((row) => (
              <ProgressRow
                key={row.type}
                label={leadTypeLabels[row.type] ?? row.type}
                value={row.count}
                total={Math.max(data.stats.totalLeads, 1)}
                tone="bg-purple-500"
              />
            ))}
          </div>
        </SectionCard>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <SectionCard
          title="Property Approval Queue"
          description="Recent properties waiting for admin moderation."
          action={
            <Link href="/admin/properties?status=PENDING_REVIEW" className="text-sm font-medium text-primary hover:underline">
              View all
            </Link>
          }
        >
          <div className="grid gap-3">
            {data.pendingProperties.map((property) => (
              <Link
                key={property.id}
                href={`/admin/properties/${property.id}`}
                className="grid gap-3 rounded-lg border p-3 hover:border-primary/60 sm:grid-cols-[96px_1fr]"
              >
                <div className="overflow-hidden rounded-md bg-muted">
                  {property.images[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={property.images[0].url}
                      alt={property.images[0].altText ?? property.title}
                      className="h-20 w-full object-cover"
                    />
                  ) : null}
                </div>
                <div>
                  <p className="font-semibold">{property.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {property.locality}, {property.city}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {ownerName(property.owner)} - {formatDate(property.updatedAt)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </SectionCard>

        <SectionCard title="Safety / KYC Alerts" description="Owners needing document or verification action.">
          <div className="grid gap-3">
            {data.riskOwners.map((owner) => (
              <Link
                key={owner.id}
                href={`/admin/modules/kyc?ownerId=${owner.id}`}
                className="rounded-lg border p-3 hover:border-primary/60"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{owner.ownerName}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {ownerVerificationStatusLabels[owner.verificationStatus]}
                    </p>
                  </div>
                  <ShieldAlert className="h-5 w-5 text-amber-600" aria-hidden="true" />
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  {owner.pendingDocuments} pending docs - {owner.rejectedDocuments} rejected docs -{" "}
                  {owner._count.properties} properties
                </p>
              </Link>
            ))}
          </div>
        </SectionCard>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <SectionCard title="Package Request History" description="Recent owner subscription changes.">
          <div className="grid gap-3">
            {data.packageRequests.map((request) => (
              <div key={request.id} className="rounded-lg border p-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">{ownerName(request.owner)}</p>
                  <span className="rounded-full bg-secondary px-2 py-1 text-xs font-semibold">
                    {request.status}
                  </span>
                </div>
                <p className="mt-1 text-muted-foreground">
                  {ownerPlanLabels[request.currentPlan]} to {ownerPlanLabels[request.requestedPlan]}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{formatDate(request.createdAt)}</p>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title="Recent Admin Activity"
          description="Latest audit events from the command center."
          action={<Activity className="h-5 w-5 text-primary" aria-hidden="true" />}
        >
          <div className="grid gap-3">
            {data.recentAuditLogs.map((log) => (
              <div key={log.id} className="rounded-lg border p-3 text-sm">
                <p className="font-semibold">{log.action.replaceAll("_", " ")}</p>
                <p className="mt-1 text-muted-foreground">
                  {log.entityType} - {log.adminUser?.name ?? "System"}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{formatDate(log.createdAt)}</p>
              </div>
            ))}
          </div>
        </SectionCard>
      </section>
    </div>
  );
}
