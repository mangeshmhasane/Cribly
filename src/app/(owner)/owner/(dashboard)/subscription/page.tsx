import Link from "next/link";
import {
  AlertCircle,
  Clock3,
  Download,
  Home,
  IndianRupee,
  PackageCheck,
  WalletCards,
} from "lucide-react";
import {
  CommandHero,
  MetricCard,
  ProgressRow,
  SectionCard,
} from "@/features/admin/components/command-center";
import { OwnerAddOnRequestPanel } from "@/features/owner/packages/components/owner-add-on-request-panel";
import { OwnerPackageRequestForm } from "@/features/owner/packages/components/owner-package-request-form";
import { OwnerPackageRequestHistory } from "@/features/owner/packages/components/owner-package-request-history";
import {
  billingCycleLabels,
  getOwnerBillingNotifications,
  getPlanLifecycle,
  getRecommendedOwnerPlan,
  ownerPackagePlanConfig,
  ownerPackagePlanLabels,
} from "@/features/owner/packages/package-plans";
import { getOwnerPackagePageData } from "@/features/owner/packages/queries";
import { OwnerRazorpayCheckoutButton } from "@/features/owner/payments/components/owner-razorpay-checkout-button";
import { PaymentTimeline } from "@/features/payments/components/payment-timeline";
import { getOwnerPurchaseTypeLabel } from "@/features/payments/owner-payment-types";
import { getPaymentDocumentLabel } from "@/features/payments/payment-receipt";
import { isRazorpayConfigured } from "@/features/payments/razorpay";
import { formatDate, formatInr } from "@/lib/format";

function formatOptionalDate(value: Date | null | undefined) {
  return value ? formatDate(value) : "Not set";
}

function paymentTone(status: string) {
  if (status === "PAID") {
    return "bg-emerald-50 text-emerald-700";
  }

  if (status === "PENDING") {
    return "bg-amber-50 text-amber-700";
  }

  if (["FAILED", "CANCELLED", "EXPIRED"].includes(status)) {
    return "bg-rose-50 text-rose-700";
  }

  return "bg-slate-100 text-slate-700";
}

export default async function OwnerSubscriptionPage() {
  const data = await getOwnerPackagePageData();

  if (!data) {
    return (
      <CommandHero
        eyebrow="Owner portal"
        title="Subscription"
        description="No owner profile is available for this session."
      />
    );
  }

  const pendingPaymentAmount = data.pendingPayments.reduce(
    (total, payment) => total + payment.finalAmount,
    0,
  );
  const retryPaymentAmount = data.retryPayments.reduce(
    (total, payment) => total + payment.finalAmount,
    0,
  );
  const paidPayments = data.planPayments.filter((payment) => payment.status === "PAID");
  const pendingPlanPayment = data.pendingPayments.find((payment) => payment.purchaseType === "PLAN");
  const latestPayments = data.planPayments.slice(0, 8);
  const latestActivePayment = paidPayments[0] ?? null;
  const razorpayConfigured = isRazorpayConfigured();
  const notifications = getOwnerBillingNotifications({
    plan: data.owner.plan,
    planExpiresAt: data.owner.planExpiresAt,
    pendingPaymentCount: data.pendingPayments.length,
    pendingPaymentAmount,
  }).map((notification) => ({
    ...notification,
    href: notification.href
      .replace("/owner/payments", "/owner/subscription")
      .replace("/owner/packages", "/owner/subscription"),
  }));
  const planLifecycle = getPlanLifecycle({
    plan: data.owner.plan,
    planExpiresAt: data.owner.planExpiresAt,
    pendingPaymentCount: data.pendingPayments.length,
  });
  const recommendedPlan = getRecommendedOwnerPlan({
    plan: data.owner.plan,
    activeProperties: data.usage.activeProperties,
    totalLeads: data.usage.totalLeads,
  });
  const currentPlanConfig = ownerPackagePlanConfig[data.owner.plan];
  const recommendedConfig = ownerPackagePlanConfig[recommendedPlan];
  const basePlanPropertyLimit = currentPlanConfig.propertyLimit;
  const extraPropertySlots = Math.max(data.owner.propertyLimit - basePlanPropertyLimit, 0);
  const propertySlotHelper =
    extraPropertySlots > 0
      ? `${ownerPackagePlanLabels[data.owner.plan]} includes ${basePlanPropertyLimit}; +${extraPropertySlots} extra slot${extraPropertySlots === 1 ? "" : "s"}`
      : `${ownerPackagePlanLabels[data.owner.plan]} includes ${basePlanPropertyLimit} slot${basePlanPropertyLimit === 1 ? "" : "s"}`;
  const propertyLimitUsedPercent = Math.round(
    (data.usage.totalProperties / Math.max(data.owner.propertyLimit, 1)) * 100,
  );
  const leadActivityTotal = Math.max(data.usage.totalLeads, data.usage.leadsThisMonth, 1);

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="Owner subscription"
        title="Subscription"
        description="Manage your CRIBLY plan, renewals, Razorpay payments, add-ons, receipts, and subscription approvals from one simple place."
        actions={
          <>
            <a
              href="#choose-plan"
              className="inline-flex h-10 items-center rounded-md bg-white px-4 text-sm font-semibold text-slate-950 hover:bg-white/90"
            >
              Choose plan
            </a>
            <a
              href="#invoices"
              className="inline-flex h-10 items-center rounded-md border border-white/20 px-4 text-sm font-semibold text-white hover:bg-white/10"
            >
              View invoices
            </a>
          </>
        }
      >
        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded-lg border border-white/10 bg-white/10 p-4">
            <p className="text-sm text-white/65">Current plan</p>
            <p className="mt-1 text-2xl font-semibold">{ownerPackagePlanLabels[data.owner.plan]}</p>
            <p className="mt-2 text-sm text-white/70">
              {billingCycleLabels[data.owner.billingCycle]} billing | Valid till{" "}
              {formatOptionalDate(data.owner.planExpiresAt)}
            </p>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/10 p-4">
            <p className="text-sm text-white/65">This month</p>
            <p className="mt-1 text-2xl font-semibold">{data.usage.leadsThisMonth} leads</p>
            <p className="mt-2 text-sm text-white/70">
              {data.usage.totalLeads} total leads received
            </p>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/10 p-4">
            <p className="text-sm text-white/65">Recommended next step</p>
            <p className="mt-1 text-2xl font-semibold">{ownerPackagePlanLabels[recommendedPlan]}</p>
            <p className="mt-2 text-sm text-white/70">
              Starts at {formatInr(recommendedConfig.prices.MONTHLY)} / month
            </p>
          </div>
        </div>
      </CommandHero>

      {notifications.length > 0 ? (
        <section className="grid gap-3 md:grid-cols-2">
          {notifications.map((notification) => (
            <Link
              key={notification.key}
              href={notification.href}
              className="rounded-lg border bg-card p-4 shadow-sm transition hover:border-primary/50"
            >
              <div className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                  <AlertCircle className="h-5 w-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block font-semibold">{notification.title}</span>
                  <span className="mt-1 block text-sm leading-6 text-muted-foreground">
                    {notification.message}
                  </span>
                  <span className="mt-2 block text-sm font-semibold text-primary">
                    {notification.actionLabel}
                  </span>
                </span>
              </div>
            </Link>
          ))}
        </section>
      ) : null}

      <section className="grid gap-3 md:hidden">
        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm text-muted-foreground">Current plan</p>
              <h2 className="mt-1 text-2xl font-semibold">
                {ownerPackagePlanLabels[data.owner.plan]}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {billingCycleLabels[data.owner.billingCycle]} | Valid till{" "}
                {formatOptionalDate(data.owner.planExpiresAt)}
              </p>
            </div>
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-semibold ${paymentTone(
                planLifecycle.tone === "rose" ? "FAILED" : planLifecycle.tone === "amber" ? "PENDING" : "PAID",
              )}`}
            >
              {planLifecycle.label}
            </span>
          </div>
          <div className="mt-4 grid gap-3">
            <ProgressRow
              label="Property slots"
              value={data.usage.totalProperties}
              total={data.owner.propertyLimit}
            />
            <ProgressRow
              label="Lead activity"
              value={data.usage.leadsThisMonth}
              total={leadActivityTotal}
              tone="bg-emerald-600"
            />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <a
              href="#choose-plan"
              className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-3 text-sm font-semibold text-primary-foreground"
            >
              Choose plan
            </a>
            <a
              href="#invoices"
              className="inline-flex h-10 items-center justify-center rounded-md border px-3 text-sm font-semibold"
            >
              Invoices
            </a>
          </div>
        </div>
      </section>

      <section className="hidden gap-4 sm:grid-cols-2 md:grid xl:grid-cols-5">
        <MetricCard
          label="Plan status"
          value={planLifecycle.label}
          helper={planLifecycle.helper}
          icon={PackageCheck}
          tone={planLifecycle.tone}
        />
        <MetricCard
          label="Property slots"
          value={`${data.usage.totalProperties}/${data.owner.propertyLimit}`}
          helper={propertySlotHelper}
          icon={Home}
          tone={propertyLimitUsedPercent >= 90 ? "amber" : "blue"}
        />
        <MetricCard
          label="Monthly leads"
          value={data.usage.leadsThisMonth}
          helper={`${data.usage.totalLeads} total leads`}
          icon={WalletCards}
          tone="emerald"
        />
        <MetricCard
          label="Pending payment"
          value={formatInr(pendingPaymentAmount)}
          helper={`${data.pendingPayments.length} invoice${data.pendingPayments.length === 1 ? "" : "s"}`}
          icon={IndianRupee}
          tone={pendingPaymentAmount > 0 ? "amber" : "slate"}
        />
        <MetricCard
          label="Needs retry"
          value={data.retryPayments.length}
          helper={retryPaymentAmount > 0 ? formatInr(retryPaymentAmount) : "No failed payments"}
          icon={AlertCircle}
          tone={data.retryPayments.length > 0 ? "rose" : "emerald"}
        />
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <SectionCard title="Plan usage" description="Clear limits help owners understand what their subscription unlocks.">
          <div className="grid gap-4">
            <ProgressRow label="Property slots" value={data.usage.totalProperties} total={data.owner.propertyLimit} />
            <ProgressRow
              label="Lead limit this month"
              value={data.usage.leadsThisMonth}
              total={leadActivityTotal}
              tone="bg-emerald-600"
            />
            <ProgressRow
              label="Export-ready leads"
              value={data.usage.exportedReadyLeads}
              total={leadActivityTotal}
              tone="bg-purple-600"
            />
            <div className="grid gap-3 rounded-lg border bg-background p-4 sm:grid-cols-3">
              <div>
                <p className="text-sm text-muted-foreground">Base plan slots</p>
                <p className="mt-1 text-2xl font-semibold">{basePlanPropertyLimit}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {ownerPackagePlanLabels[data.owner.plan]} plan
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Extra slots</p>
                <p className="mt-1 text-2xl font-semibold">+{extraPropertySlots}</p>
                <p className="mt-1 text-xs text-muted-foreground">Purchased add-ons</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total slots</p>
                <p className="mt-1 text-2xl font-semibold">{data.owner.propertyLimit}</p>
                <p className="mt-1 text-xs text-muted-foreground">Usable property limit</p>
              </div>
            </div>
            <div className="grid gap-3 rounded-lg border bg-background p-4 sm:grid-cols-3">
              <div>
                <p className="text-sm text-muted-foreground">Active listings</p>
                <p className="mt-1 text-2xl font-semibold">{data.usage.activeProperties}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Under review</p>
                <p className="mt-1 text-2xl font-semibold">{data.usage.pendingReviewProperties}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Converted leads</p>
                <p className="mt-1 text-2xl font-semibold">{data.usage.convertedLeads}</p>
              </div>
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Access included" description="These switches are managed by your active plan and CRIBLY admin.">
          <div className="grid gap-3">
            {[
              ["WhatsApp lead access", currentPlanConfig.whatsappLeadAccess],
              ["Lead export", currentPlanConfig.leadExportAccess],
              ["CRIBLY support", currentPlanConfig.supportFromCribly],
              ["Featured listing", currentPlanConfig.rankingPlacement],
            ].map(([label, enabled]) => (
              <div key={String(label)} className="flex items-center justify-between gap-3 rounded-lg border bg-background p-3">
                <span className="font-medium">{label}</span>
                <span
                  className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                    enabled ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {enabled ? "Included" : "Not included"}
                </span>
              </div>
            ))}
          </div>
        </SectionCard>
      </section>

      {data.pendingPayments.length > 0 || data.retryPayments.length > 0 ? (
        <SectionCard
          title="Pay online"
          description="All owner payments now go through Razorpay. Failed or expired invoices can be retried with a fresh Razorpay order."
        >
          <div className="grid gap-3">
            {[...data.pendingPayments, ...data.retryPayments].map((payment) => (
              <article key={payment.id} className="grid gap-4 rounded-lg border bg-background p-4 lg:grid-cols-[1fr_auto] lg:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold">
                      {getOwnerPurchaseTypeLabel(payment.purchaseType)}
                    </h3>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${paymentTone(payment.status)}`}>
                      {payment.status}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {ownerPackagePlanLabels[payment.plan]} | {billingCycleLabels[payment.billingCycle]} |{" "}
                    {formatInr(payment.finalAmount)}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Created {formatDate(payment.createdAt)}
                    {payment.expiresAt ? ` | Valid till ${formatDate(payment.expiresAt)}` : ""}
                  </p>
                </div>
                <OwnerRazorpayCheckoutButton
                  paymentId={payment.id}
                  isConfigured={razorpayConfigured}
                  disabled={!["PENDING", "FAILED", "CANCELLED", "EXPIRED"].includes(payment.status)}
                  label={payment.status === "PENDING" ? "Pay online" : "Retry payment"}
                  pendingLabel={payment.status === "PENDING" ? "Preparing payment..." : "Preparing retry..."}
                />
              </article>
            ))}
          </div>
        </SectionCard>
      ) : latestActivePayment ? (
        <SectionCard title="Payment timeline" description="Your latest successful plan payment.">
          <PaymentTimeline payment={latestActivePayment} />
        </SectionCard>
      ) : null}

      <section id="choose-plan" className="grid gap-4">
        <OwnerPackageRequestForm
          currentPlan={data.owner.plan}
          currentBillingCycle={data.owner.billingCycle}
          pendingPlan={pendingPlanPayment?.plan ?? null}
          recommendedPlan={recommendedPlan}
          pgVerificationStatus={data.addOns.pgVerificationPayment?.status ?? null}
        />

        <OwnerAddOnRequestPanel
          currentPlan={data.owner.plan}
          pgVerificationStatus={data.addOns.pgVerificationPayment?.status ?? null}
          pendingAddOnTypes={data.pendingPayments
            .map((payment) => payment.addOnCode)
            .filter((value): value is string => Boolean(value))}
        />
      </section>

      <section id="invoices" className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <SectionCard
          title="Invoices and receipts"
          description="Receipts are available once Razorpay confirms the payment."
          action={
            <Link href="/owner/support" className="text-sm font-medium text-primary hover:underline">
              Need help?
            </Link>
          }
        >
          <div className="grid gap-3 md:hidden">
            {latestPayments.map((payment) => (
              <article key={payment.id} className="rounded-xl border bg-background p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">
                      {payment.receiptNumber ?? payment.id.slice(0, 8)}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {getOwnerPurchaseTypeLabel(payment.purchaseType)}
                    </p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${paymentTone(payment.status)}`}>
                    {payment.status}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                  <div className="rounded-lg bg-card p-3">
                    <p className="text-xs text-muted-foreground">Amount</p>
                    <p className="mt-1 font-semibold">{formatInr(payment.finalAmount)}</p>
                  </div>
                  <div className="rounded-lg bg-card p-3">
                    <p className="text-xs text-muted-foreground">Date</p>
                    <p className="mt-1 font-semibold">
                      {payment.paidAt ? formatDate(payment.paidAt) : formatDate(payment.createdAt)}
                    </p>
                  </div>
                </div>
                <div className="mt-3">
                  {payment.status === "PAID" ? (
                    <Link
                      href={`/owner/payments/${payment.id}/receipt`}
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md border bg-card text-sm font-semibold text-primary"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      {getPaymentDocumentLabel(payment.status)}
                    </Link>
                  ) : (
                    <span className="block rounded-md border bg-card px-3 py-2 text-center text-xs text-muted-foreground">
                      Receipt available after payment
                    </span>
                  )}
                </div>
              </article>
            ))}
            {latestPayments.length === 0 ? (
              <div className="rounded-lg border bg-background p-6 text-center text-sm text-muted-foreground">
                No invoices yet. Choose a plan or add-on to generate the first invoice.
              </div>
            ) : null}
          </div>

          <div className="hidden overflow-x-auto md:block">
            <table className="min-w-full text-sm">
              <thead className="text-left text-muted-foreground">
                <tr className="border-b">
                  <th className="py-3 pr-4 font-medium">Invoice</th>
                  <th className="py-3 pr-4 font-medium">Type</th>
                  <th className="py-3 pr-4 font-medium">Amount</th>
                  <th className="py-3 pr-4 font-medium">Status</th>
                  <th className="py-3 pr-4 font-medium">Date</th>
                  <th className="py-3 pr-4 font-medium">Receipt</th>
                </tr>
              </thead>
              <tbody>
                {latestPayments.map((payment) => (
                  <tr key={payment.id} className="border-b last:border-0">
                    <td className="py-3 pr-4 font-medium">
                      {payment.receiptNumber ?? payment.id.slice(0, 8)}
                    </td>
                    <td className="py-3 pr-4 text-muted-foreground">
                      {getOwnerPurchaseTypeLabel(payment.purchaseType)}
                    </td>
                    <td className="py-3 pr-4 font-semibold">{formatInr(payment.finalAmount)}</td>
                    <td className="py-3 pr-4">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${paymentTone(payment.status)}`}>
                        {payment.status}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-muted-foreground">
                      {payment.paidAt ? formatDate(payment.paidAt) : formatDate(payment.createdAt)}
                    </td>
                    <td className="py-3 pr-4">
                      {payment.status === "PAID" ? (
                        <Link
                          href={`/owner/payments/${payment.id}/receipt`}
                          className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
                        >
                          <Download className="h-4 w-4" aria-hidden="true" />
                          {getPaymentDocumentLabel(payment.status)}
                        </Link>
                      ) : (
                        <span className="text-xs text-muted-foreground">After payment</span>
                      )}
                    </td>
                  </tr>
                ))}
                {latestPayments.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-muted-foreground">
                      No invoices yet. Choose a plan or add-on to generate the first invoice.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </SectionCard>

        <SectionCard title="Subscription requests" description="CRIBLY approval creates the Razorpay invoice.">
          <OwnerPackageRequestHistory requests={data.packageRequests} />
          {data.packageRequests.length === 0 ? (
            <div className="mt-4 rounded-lg border bg-background p-4 text-sm text-muted-foreground">
              No subscription approval history yet.
            </div>
          ) : null}
          <div className="mt-4 rounded-lg border bg-background p-4">
            <div className="flex items-start gap-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                <Clock3 className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="font-semibold">How it works</p>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  Choose a subscription, CRIBLY approves pricing, then you pay the generated invoice by Razorpay.
                  Access updates automatically after successful payment.
                </p>
              </div>
            </div>
          </div>
        </SectionCard>
      </section>
    </div>
  );
}
