import Link from "next/link";
import {
  Activity,
  Building2,
  CircleAlert,
  Download,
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
import { leadTypeLabels } from "@/features/admin/leads/admin-lead-status";
import { ownerPlanLabels, ownerVerificationStatusLabels } from "@/features/admin/owners/owner-labels";
import { adminPropertyStatusLabels } from "@/features/admin/properties/admin-property-labels";
import { getAdminReportsData } from "@/features/admin/reports/queries";
import { billingCycleLabels } from "@/features/owner/packages/package-plans";
import { formatDate, formatInr } from "@/lib/format";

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
        actions={
          <Link
            href="/admin/modules/reports/export"
            className="inline-flex h-10 items-center gap-2 rounded-md bg-white px-4 text-sm font-semibold text-slate-950 hover:bg-white/90"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export CSV
          </Link>
        }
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

      <section className="grid gap-4 md:grid-cols-4">
        <div className="rounded-lg border bg-card p-4 shadow-sm">
          <p className="text-sm font-medium text-muted-foreground">Approval rate</p>
          <p className="mt-2 text-3xl font-semibold">{data.stats.approvalRate}%</p>
          <p className="mt-1 text-xs text-muted-foreground">Approved supply / total supply</p>
        </div>
        <div className="rounded-lg border bg-card p-4 shadow-sm">
          <p className="text-sm font-medium text-muted-foreground">Lead conversion</p>
          <p className="mt-2 text-3xl font-semibold">{data.stats.leadConversionRate}%</p>
          <p className="mt-1 text-xs text-muted-foreground">Converted leads / total leads</p>
        </div>
        <div className="rounded-lg border bg-card p-4 shadow-sm">
          <p className="text-sm font-medium text-muted-foreground">Paid adoption</p>
          <p className="mt-2 text-3xl font-semibold">{data.stats.paidOwnerAdoptionRate}%</p>
          <p className="mt-1 text-xs text-muted-foreground">Paid owners / all owners</p>
        </div>
        <div className="rounded-lg border bg-card p-4 shadow-sm">
          <p className="text-sm font-medium text-muted-foreground">Renewal risk</p>
          <p className="mt-2 text-3xl font-semibold">{data.stats.renewalRiskRate}%</p>
          <p className="mt-1 text-xs text-muted-foreground">Expiring or expired paid owners</p>
        </div>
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

      <section className="grid gap-6">
        <SectionCard title="Lead Conversion Funnel" description="Lead journey from fresh request to conversion.">
          <div className="grid gap-3">
            {data.leadFunnel.map((row) => {
              const percent = Math.round((row.count / leadFunnelTotal) * 100);

              return (
                <div key={row.status} className="grid gap-2 rounded-lg border p-3">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="font-medium">{row.label}</span>
                    <span className="text-muted-foreground">
                      {row.count} · {percent}%
                    </span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-secondary">
                    <div
                      className={`h-full rounded-full ${
                        row.status === "CONVERTED" ? "bg-emerald-500" : "bg-blue-600"
                      }`}
                      style={{ width: barWidth(row.count, leadFunnelTotal) }}
                    />
                  </div>
                </div>
              );
            })}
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
        <SectionCard title="Top Locality Demand" description="Preferred localities from seeker leads and Request PG forms.">
          <div className="grid gap-3">
            {data.leadsByLocality.map((row) => (
              <ProgressRow
                key={row.locality}
                label={row.locality}
                value={row.count}
                total={maxCount(data.leadsByLocality)}
                tone="bg-emerald-500"
              />
            ))}
            {data.leadsByLocality.length === 0 ? (
              <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
                Locality demand appears after leads include preferred areas.
              </p>
            ) : null}
          </div>
        </SectionCard>

        <SectionCard title="Supply vs Demand Signal" description="Use this to decide where CRIBLY should onboard more PGs.">
          <div className="grid gap-3">
            <p className="rounded-md bg-muted p-3 text-sm text-muted-foreground">
              Compare Top Locality Demand with Top Cities By Listings. If demand is high in a locality
              but inventory is thin, that should become an owner onboarding target.
            </p>
            <Link
              href="/admin/modules/request-pg"
              className="inline-flex h-10 w-fit items-center rounded-md border px-4 text-sm font-medium hover:bg-accent"
            >
              Open Request PG queue
            </Link>
          </div>
        </SectionCard>
      </section>

      <section className="grid gap-6">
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

      <section className="grid gap-6">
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
