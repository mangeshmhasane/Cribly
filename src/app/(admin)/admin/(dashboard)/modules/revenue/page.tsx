import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  BadgeIndianRupee,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  History,
  PackageCheck,
  ReceiptText,
  TrendingUp,
  UsersRound,
  WalletCards,
} from "lucide-react";
import {
  CommandHero,
  MetricCard,
  ProgressRow,
  SectionCard,
} from "@/features/admin/components/command-center";
import { getRevenueModuleData } from "@/features/admin/platform-modules/queries";
import {
  billingCycleLabels,
  ownerPackagePlanConfig,
  ownerPackagePlanLabels,
} from "@/features/owner/packages/package-plans";
import { formatDate, formatInr } from "@/lib/format";
import { requireAdminPermission } from "@/server/auth/current-admin";

function daysUntil(date: Date | null) {
  if (!date) {
    return null;
  }

  return Math.ceil((new Date(date).getTime() - Date.now()) / 86400000);
}

function contactLine(owner: { contactPhone: string | null; contactEmail: string | null }) {
  return owner.contactPhone ?? owner.contactEmail ?? "Contact not listed";
}

function RenewalRow({
  owner,
  tone,
}: {
  owner: {
    id: string;
    ownerName: string;
    contactPhone: string | null;
    contactEmail: string | null;
    plan: keyof typeof ownerPackagePlanLabels;
    billingCycle: keyof typeof billingCycleLabels;
    planFinalAmount: number;
    planExpiresAt: Date | null;
    _count: {
      properties: number;
      leads: number;
    };
  };
  tone: "amber" | "rose";
}) {
  const remainingDays = daysUntil(owner.planExpiresAt);

  return (
    <Link
      href={`/admin/owners/${owner.id}`}
      className="rounded-lg border bg-background p-4 transition hover:border-primary/50"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-semibold">{owner.ownerName}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {ownerPackagePlanLabels[owner.plan]} - {billingCycleLabels[owner.billingCycle]} -{" "}
            {formatInr(owner.planFinalAmount)}
          </p>
        </div>
        <span
          className={
            tone === "rose"
              ? "rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700"
              : "rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700"
          }
        >
          {remainingDays === null
            ? "No expiry"
            : remainingDays < 0
              ? `${Math.abs(remainingDays)} days overdue`
              : `${remainingDays} days left`}
        </span>
      </div>
      <div className="mt-3 grid gap-2 text-sm text-muted-foreground sm:grid-cols-3">
        <span>{contactLine(owner)}</span>
        <span>{owner._count.properties} properties</span>
        <span>{owner._count.leads} leads</span>
      </div>
    </Link>
  );
}

export default async function AdminRevenueModulePage() {
  await requireAdminPermission("admin.revenue.view");
  const data = await getRevenueModuleData();
  const totalRevenuePipeline = data.stats.paidAmount + data.stats.pendingAmount;
  const paymentSuccessRate =
    data.stats.totalPayments > 0
      ? Math.round((data.stats.paidPayments / data.stats.totalPayments) * 100)
      : 0;
  const discountRate =
    data.stats.paidAmount + data.stats.discountAmount > 0
      ? Math.round(
          (data.stats.discountAmount / (data.stats.paidAmount + data.stats.discountAmount)) * 100,
        )
      : 0;
  const totalOwnerCount = data.stats.paidOwnerCount + data.stats.freeOwnerCount;
  const paidOwnerPercent =
    totalOwnerCount > 0 ? Math.round((data.stats.paidOwnerCount / totalOwnerCount) * 100) : 0;

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="Owner monetisation"
        title="Revenue Command Center"
        description="Monitor owner package adoption, pending upgrades, discounts, payments, expiry risk, and pricing controls from one admin workspace."
        actions={
          <>
            <Link
              href="/admin/owners/package-requests"
              className="inline-flex h-10 items-center rounded-md bg-white px-4 text-sm font-semibold text-slate-950 hover:bg-white/90"
            >
              Review package requests
            </Link>
            <Link
              href="/admin/payments"
              className="inline-flex h-10 items-center rounded-md border border-white/25 px-4 text-sm font-semibold text-white hover:bg-white/10"
            >
              Open payment desk
            </Link>
          </>
        }
      >
        <div className="grid gap-4 rounded-lg bg-white p-4 text-slate-950 md:grid-cols-3">
          <ProgressRow
            label="Paid owner adoption"
            value={data.stats.paidOwnerCount}
            total={Math.max(totalOwnerCount, 1)}
            tone="bg-emerald-500"
          />
          <ProgressRow
            label="Payment success"
            value={data.stats.paidPayments}
            total={Math.max(data.stats.totalPayments, 1)}
            tone="bg-blue-600"
          />
          <ProgressRow
            label="Renewal risk"
            value={data.stats.expiringOwnerCount + data.stats.expiredOwnerCount}
            total={Math.max(
              data.stats.expiringOwnerCount + data.stats.expiredOwnerCount + data.stats.paidOwnerCount,
              1,
            )}
            tone="bg-amber-500"
          />
        </div>
      </CommandHero>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard
          label="Paid revenue"
          value={formatInr(data.stats.paidAmount)}
          helper={`${formatInr(data.stats.paidMonthAmount)} this month`}
          icon={BadgeIndianRupee}
          tone="emerald"
        />
        <MetricCard
          label="Pending pipeline"
          value={formatInr(data.stats.pendingAmount)}
          helper={`${data.stats.pendingPayments} pending invoices`}
          icon={ReceiptText}
          tone={data.stats.pendingPayments > 0 ? "amber" : "slate"}
        />
        <MetricCard
          label="Package requests"
          value={data.stats.pendingPackageRequests}
          helper={`${data.stats.packageRequests} total requests`}
          icon={PackageCheck}
          tone={data.stats.pendingPackageRequests > 0 ? "amber" : "blue"}
        />
        <MetricCard
          label="Paid owners"
          value={`${paidOwnerPercent}%`}
          helper={`${data.stats.paidOwnerCount} paid / ${data.stats.freeOwnerCount} free`}
          icon={UsersRound}
          tone="purple"
        />
        <MetricCard
          label="Discount impact"
          value={formatInr(data.stats.discountAmount)}
          helper={`${discountRate}% blended discount`}
          icon={WalletCards}
          tone={discountRate > 20 ? "amber" : "blue"}
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <SectionCard
          title="Pending package approvals"
          description="Upgrade, renewal, and billing-cycle requests waiting for admin pricing decision."
          action={
            <Link href="/admin/owners/package-requests" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
              Open all
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          }
        >
          <div className="grid gap-3">
            {data.pendingRequests.map((request) => (
              <Link
                key={request.id}
                href="/admin/owners/package-requests"
                className="rounded-lg border bg-background p-4 transition hover:border-primary/50"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{request.ownerName}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {ownerPackagePlanLabels[request.currentPlan]} to{" "}
                      {ownerPackagePlanLabels[request.requestedPlan]} -{" "}
                      {billingCycleLabels[request.billingCycle]}
                    </p>
                  </div>
                  <p className="font-semibold">
                    {formatInr(request.finalAmount ?? request.baseAmount ?? 0)}
                  </p>
                </div>
                <div className="mt-3 grid gap-2 text-sm text-muted-foreground sm:grid-cols-3">
                  <span>{contactLine(request.owner)}</span>
                  <span>{request.owner._count.properties} properties</span>
                  <span>{request.owner._count.leads} leads</span>
                </div>
                {request.message ? (
                  <p className="mt-3 rounded-md bg-muted p-2 text-sm text-muted-foreground">
                    {request.message}
                  </p>
                ) : null}
              </Link>
            ))}
            {data.pendingRequests.length === 0 ? (
              <p className="rounded-lg border bg-background p-4 text-sm text-muted-foreground">
                No pending package requests right now.
              </p>
            ) : null}
          </div>
        </SectionCard>

        <SectionCard
          title="Pending payment confirmations"
          description="Manual payments where owner invoice/payment reference needs finance review."
          action={
            <Link href="/admin/payments?status=PENDING" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
              Payment desk
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          }
        >
          <div className="grid gap-3">
            {data.pendingPayments.map((payment) => (
              <Link
                key={payment.id}
                href="/admin/payments?status=PENDING"
                className="rounded-lg border bg-background p-4 transition hover:border-primary/50"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{payment.ownerName}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {payment.receiptNumber ?? "Receipt pending"} -{" "}
                      {ownerPackagePlanLabels[payment.plan]}
                    </p>
                  </div>
                  <p className="font-semibold">{formatInr(payment.finalAmount)}</p>
                </div>
                <p className="mt-3 text-sm text-muted-foreground">
                  {payment.paymentReference
                    ? `Reference: ${payment.paymentReference}`
                    : `Created ${formatDate(payment.createdAt)}`}
                  {payment.manualPaymentMethod ? ` (${payment.manualPaymentMethod})` : ""}
                </p>
              </Link>
            ))}
            {data.pendingPayments.length === 0 ? (
              <p className="rounded-lg border bg-background p-4 text-sm text-muted-foreground">
                No pending payment confirmations right now.
              </p>
            ) : null}
          </div>
        </SectionCard>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <SectionCard
          title="Revenue by plan"
          description="Paid invoice value and discount value grouped by plan."
          action={<TrendingUp className="h-5 w-5 text-emerald-600" aria-hidden="true" />}
        >
          <div className="grid gap-4">
            {data.planRevenue.map((plan) => (
              <div key={plan.plan} className="rounded-lg border bg-background p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{ownerPackagePlanLabels[plan.plan]}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {plan.count} paid invoice{plan.count === 1 ? "" : "s"}
                    </p>
                  </div>
                  <p className="font-semibold">{formatInr(plan.amount)}</p>
                </div>
                <div className="mt-4">
                  <ProgressRow
                    label="Revenue share"
                    value={plan.amount}
                    total={Math.max(totalRevenuePipeline, 1)}
                    tone={plan.plan === "ENTERPRISE" ? "bg-purple-600" : "bg-blue-600"}
                  />
                </div>
                {plan.discountAmount > 0 ? (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Discount given: {formatInr(plan.discountAmount)}
                  </p>
                ) : null}
              </div>
            ))}
            {data.planRevenue.length === 0 ? (
              <p className="rounded-lg border bg-background p-4 text-sm text-muted-foreground">
                Paid revenue by plan will appear after payment confirmation.
              </p>
            ) : null}
          </div>
        </SectionCard>

        <SectionCard
          title="Owner plan mix"
          description="Current owner distribution across free and paid packages."
          action={<UsersRound className="h-5 w-5 text-primary" aria-hidden="true" />}
        >
          <div className="grid gap-4">
            {data.planMix.map((plan) => (
              <div key={plan.plan} className="rounded-lg border bg-background p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold">{ownerPackagePlanLabels[plan.plan]}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {ownerPackagePlanConfig[plan.plan].highlight}
                    </p>
                  </div>
                  <p className="text-2xl font-semibold">{plan.owners}</p>
                </div>
                <div className="mt-4">
                  <ProgressRow
                    label="Owner share"
                    value={plan.owners}
                    total={Math.max(totalOwnerCount, 1)}
                    tone={plan.plan === "FREE" ? "bg-slate-500" : "bg-emerald-500"}
                  />
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <SectionCard
          title="Renewal watchlist"
          description="Paid owners whose plan expires in the next 15 days."
          action={<CalendarClock className="h-5 w-5 text-amber-600" aria-hidden="true" />}
        >
          <div className="grid gap-3">
            {data.expiringOwners.map((owner) => (
              <RenewalRow key={owner.id} owner={owner} tone="amber" />
            ))}
            {data.expiringOwners.length === 0 ? (
              <p className="rounded-lg border bg-background p-4 text-sm text-muted-foreground">
                No paid plans are expiring in the next 15 days.
              </p>
            ) : null}
          </div>
        </SectionCard>

        <SectionCard
          title="Expired paid plans"
          description="Owners whose paid access has crossed expiry and may need renewal follow-up."
          action={<AlertTriangle className="h-5 w-5 text-rose-600" aria-hidden="true" />}
        >
          <div className="grid gap-3">
            {data.expiredOwners.map((owner) => (
              <RenewalRow key={owner.id} owner={owner} tone="rose" />
            ))}
            {data.expiredOwners.length === 0 ? (
              <p className="rounded-lg border bg-background p-4 text-sm text-muted-foreground">
                No expired paid plans right now.
              </p>
            ) : null}
          </div>
        </SectionCard>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_0.85fr]">
        <SectionCard
          title="Pricing reference"
          description="Current owner package pricing before admin-applied discounts."
          action={<CreditCard className="h-5 w-5 text-blue-600" aria-hidden="true" />}
        >
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {Object.entries(ownerPackagePlanConfig)
              .filter(([plan]) => plan !== "FREE")
              .map(([plan, config]) => (
                <div key={plan} className="rounded-lg border bg-background p-4">
                  <p className="font-semibold">
                    {ownerPackagePlanLabels[plan as keyof typeof ownerPackagePlanLabels]}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">{config.highlight}</p>
                  <div className="mt-4 grid gap-2 text-sm">
                    {Object.entries(config.prices).map(([cycle, price]) => (
                      <div key={cycle} className="flex justify-between gap-3">
                        <span className="text-muted-foreground">
                          {billingCycleLabels[cycle as keyof typeof billingCycleLabels]}
                        </span>
                        <span className="font-medium">{formatInr(price)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
          </div>
        </SectionCard>

        <SectionCard
          title="Recent revenue audit"
          description="Latest package and payment admin/system activity."
          action={<History className="h-5 w-5 text-primary" aria-hidden="true" />}
        >
          <div className="grid gap-3">
            {data.recentAuditLogs.map((log) => (
              <div key={log.id} className="rounded-lg border bg-background p-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{log.action.replaceAll("_", " ")}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{log.entityType}</p>
                  </div>
                  <span className="text-xs text-muted-foreground">{formatDate(log.createdAt)}</span>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  By {log.adminUser?.name ?? log.adminUser?.email ?? "System"}
                </p>
              </div>
            ))}
            {data.recentAuditLogs.length === 0 ? (
              <p className="rounded-lg border bg-background p-4 text-sm text-muted-foreground">
                Revenue audit activity will appear here after package or payment changes.
              </p>
            ) : null}
          </div>
        </SectionCard>
      </section>

      <SectionCard
        title="Revenue health checks"
        description="Quick checks to keep CRIBLY monetisation disciplined before scaling."
      >
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: "Payment success rate",
              value: `${paymentSuccessRate}%`,
              helper: `${data.stats.paidPayments}/${data.stats.totalPayments} invoices paid`,
              ok: paymentSuccessRate >= 70 || data.stats.totalPayments === 0,
            },
            {
              label: "Pending approval queue",
              value: data.stats.pendingPackageRequests,
              helper: "Package requests waiting for admin",
              ok: data.stats.pendingPackageRequests <= 5,
            },
            {
              label: "Expired paid plans",
              value: data.stats.expiredOwnerCount,
              helper: "Needs renewal follow-up",
              ok: data.stats.expiredOwnerCount === 0,
            },
            {
              label: "Lead demand this month",
              value: data.stats.leadsThisMonth,
              helper: `${data.stats.activeProperties} approved PGs creating supply`,
              ok: data.stats.leadsThisMonth > 0 || data.stats.activeProperties === 0,
            },
          ].map((check) => {
            const Icon = check.ok ? CheckCircle2 : AlertTriangle;

            return (
              <div key={check.label} className="rounded-lg border bg-background p-4">
                <Icon
                  className={check.ok ? "h-5 w-5 text-emerald-600" : "h-5 w-5 text-amber-600"}
                  aria-hidden="true"
                />
                <p className="mt-3 text-2xl font-semibold">{check.value}</p>
                <p className="mt-1 font-medium">{check.label}</p>
                <p className="mt-1 text-sm text-muted-foreground">{check.helper}</p>
              </div>
            );
          })}
        </div>
      </SectionCard>
    </div>
  );
}
