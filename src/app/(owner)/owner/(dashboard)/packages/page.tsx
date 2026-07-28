import Link from "next/link";
import {
  ArrowUpRight,
  Clock3,
  Crown,
  Home,
  PackageCheck,
  ReceiptText,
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
import { getOwnerPackagePageData } from "@/features/owner/packages/queries";
import { PaymentInstructionsCard } from "@/features/payments/components/payment-instructions-card";
import { getOwnerPurchaseTypeLabel } from "@/features/payments/owner-payment-types";
import {
  billingCycleLabels,
  getOwnerBillingNotifications,
  getPlanLifecycle,
  getRecommendedOwnerPlan,
  ownerPackagePlanConfig,
  ownerPackagePlanLabels,
} from "@/features/owner/packages/package-plans";
import { formatInr } from "@/lib/format";

function formatDateValue(value: Date | null | undefined) {
  if (!value) {
    return "Not set";
  }

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
  }).format(value);
}

export default async function OwnerPackagesPage() {
  const data = await getOwnerPackagePageData();

  if (!data) {
    return (
      <CommandHero
        eyebrow="Owner dashboard"
        title="Plans & Revenue"
        description="No owner profile is available for this session."
      />
    );
  }
  const notifications = getOwnerBillingNotifications({
    plan: data.owner.plan,
    planExpiresAt: data.owner.planExpiresAt,
    pendingPaymentCount: data.pendingPayments.length,
    pendingPaymentAmount: data.pendingPayments.reduce((total, payment) => total + payment.finalAmount, 0),
  });
  const pendingPaymentAmount = data.pendingPayments.reduce(
    (total, payment) => total + payment.finalAmount,
    0,
  );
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
  const recommendedConfig = ownerPackagePlanConfig[recommendedPlan];
  const propertyLimitUsedPercent = Math.round(
    (data.usage.totalProperties / Math.max(data.owner.propertyLimit, 1)) * 100,
  );
  const leadConversionPercent =
    data.usage.totalLeads > 0
      ? Math.round((data.usage.convertedLeads / data.usage.totalLeads) * 100)
      : 0;

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="Plans & Revenue"
        title={`${ownerPackagePlanLabels[data.owner.plan]} plan`}
        description="Manage your CRIBLY package, renewal, property limit, and payment requests."
        actions={
          <>
            <Link
              href="#request-package"
              className="inline-flex h-10 items-center rounded-md bg-white px-4 text-sm font-semibold text-slate-950 hover:bg-white/90"
            >
              Renew or upgrade
            </Link>
            <Link
              href="/owner/payments"
              className="inline-flex h-10 items-center rounded-md border border-white/20 px-4 text-sm font-semibold text-white hover:bg-white/10"
            >
              View invoices
            </Link>
          </>
        }
      >
        <div className="grid gap-4 rounded-lg bg-white p-4 text-slate-950 md:grid-cols-3">
          <ProgressRow
            label="Active properties"
            value={data.usage.activeProperties}
            total={Math.max(data.owner.propertyLimit, 1)}
            tone="bg-blue-600"
          />
          <ProgressRow
            label="Leads received"
            value={data.usage.totalLeads}
            total={Math.max(data.usage.totalLeads + 10, 1)}
            tone="bg-emerald-500"
          />
          <ProgressRow
            label="Export-ready leads"
            value={data.usage.exportedReadyLeads}
            total={Math.max(data.usage.totalLeads, 1)}
            tone="bg-purple-500"
          />
        </div>
      </CommandHero>

      {notifications.length > 0 ? (
        <section className="grid gap-3 md:grid-cols-2">
          {notifications.map((notification) => (
            <div
              key={notification.title}
              className={`rounded-lg border p-4 ${
                notification.tone === "rose"
                  ? "border-rose-200 bg-rose-50 text-rose-950"
                  : notification.tone === "amber"
                    ? "border-amber-200 bg-amber-50 text-amber-950"
                    : "border-blue-200 bg-blue-50 text-blue-950"
              }`}
            >
              <p className="font-semibold">{notification.title}</p>
              <p className="mt-1 text-sm opacity-80">{notification.message}</p>
              <Link
                href={notification.href}
                className="mt-3 inline-flex text-sm font-semibold underline-offset-4 hover:underline"
              >
                {notification.actionLabel}
              </Link>
            </div>
          ))}
        </section>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard
          label="Current plan"
          value={ownerPackagePlanLabels[data.owner.plan]}
          helper={`${billingCycleLabels[data.owner.billingCycle]} billing`}
          icon={Crown}
          tone="purple"
        />
        <MetricCard
          label="Plan health"
          value={planLifecycle.label}
          helper={
            planLifecycle.daysLeft !== null
              ? `${Math.max(planLifecycle.daysLeft, 0)} days left`
              : planLifecycle.helper
          }
          icon={Clock3}
          tone={planLifecycle.tone}
        />
        <MetricCard
          label="Current billing"
          value={formatInr(data.owner.planFinalAmount)}
          helper={
            data.owner.planDiscountAmount > 0
              ? `${formatInr(data.owner.planDiscountAmount)} discount applied`
              : `Started ${formatDateValue(data.owner.planStartedAt)}`
          }
          icon={PackageCheck}
          tone="amber"
        />
        <MetricCard
          label="Pending invoices"
          value={data.pendingPayments.length}
          helper={pendingPaymentAmount > 0 ? formatInr(pendingPaymentAmount) : "No pending invoice"}
          icon={ReceiptText}
          tone={data.pendingPayments.length > 0 ? "amber" : "slate"}
        />
        <MetricCard
          label="Property limit"
          value={`${data.usage.totalProperties} / ${data.owner.propertyLimit}`}
          helper={`${data.usage.activeProperties} approved, ${propertyLimitUsedPercent}% used`}
          icon={Home}
          tone={propertyLimitUsedPercent >= 90 ? "amber" : "blue"}
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <SectionCard
          title="Recommended next action"
          description={
            recommendedPlan === data.owner.plan
              ? "Your current plan matches your current usage. Renew before expiry if you want uninterrupted access."
              : `${ownerPackagePlanLabels[recommendedPlan]} fits your current property and lead usage better.`
          }
          action={
            <Link href="#request-package" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
              Request now
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          }
        >
          <div className="rounded-lg border bg-gradient-to-br from-blue-50 to-emerald-50 p-4">
            <p className="text-sm font-medium text-muted-foreground">Suggested plan</p>
            <h2 className="mt-1 text-2xl font-semibold">{ownerPackagePlanLabels[recommendedPlan]}</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{recommendedConfig.description}</p>
            <div className="mt-4 grid gap-2 text-sm">
              <p>{recommendedConfig.propertyLimit} active properties included</p>
              <p>{recommendedConfig.dashboardLevel} dashboard</p>
              <p>{recommendedConfig.whatsappLeadAccess ? "WhatsApp/callback access included" : "Standard lead workflow"}</p>
              <p>{recommendedConfig.rankingPlacement ? "Featured placement included" : "Standard listing rank"}</p>
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Owner revenue signals" description="Quick context only. Detailed lead analytics stay in dashboard and leads.">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border bg-background p-4">
              <p className="text-sm text-muted-foreground">Lead conversion</p>
              <p className="mt-1 text-2xl font-semibold">{leadConversionPercent}%</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {data.usage.convertedLeads} converted from {data.usage.totalLeads}
              </p>
            </div>
            <div className="rounded-lg border bg-background p-4">
              <p className="text-sm text-muted-foreground">Under review</p>
              <p className="mt-1 text-2xl font-semibold">{data.usage.pendingReviewProperties}</p>
              <p className="mt-1 text-xs text-muted-foreground">Listings awaiting admin</p>
            </div>
            <div className="rounded-lg border bg-background p-4">
              <p className="text-sm text-muted-foreground">Needs fixes</p>
              <p className="mt-1 text-2xl font-semibold">{data.usage.rejectedProperties}</p>
              <p className="mt-1 text-xs text-muted-foreground">Rejected listings</p>
            </div>
          </div>
        </SectionCard>
      </section>

      {data.pendingPayments.length > 0 ? (
        <div className="grid gap-6">
          <PaymentInstructionsCard
            instructions={data.paymentInstructions}
            title="Payment instructions"
            description="Use these official CRIBLY details for your pending invoice, then submit the reference from Payments."
          />
          <SectionCard
            title="Pending payment"
            description="Your plan request has created an invoice. Razorpay checkout will be connected later; for now CRIBLY admin confirms manual payment."
            action={
              <Link href="/owner/payments" className="text-sm font-medium text-primary hover:underline">
                Open payments
              </Link>
            }
          >
            <div className="grid gap-3 md:grid-cols-2">
              {data.pendingPayments.map((payment) => (
                <div key={payment.id} className="rounded-lg border bg-amber-50/60 p-4 text-sm">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">
                        {getOwnerPurchaseTypeLabel(payment.purchaseType)}
                      </p>
                      <p className="mt-1 text-muted-foreground">
                        {ownerPackagePlanLabels[payment.plan]} - {payment.receiptNumber ?? "Receipt pending"} -{" "}
                        {formatInr(payment.finalAmount)}
                      </p>
                    </div>
                    <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-700">
                      {payment.status}
                    </span>
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground">
                    Pay now button is Razorpay-ready and will be enabled after live keys are connected.
                  </p>
                  {payment.paymentReference ? (
                    <p className="mt-2 rounded-md bg-emerald-50 p-2 text-xs text-emerald-700">
                      Reference submitted: {payment.paymentReference}
                      {payment.manualPaymentMethod ? ` (${payment.manualPaymentMethod})` : ""}
                      {payment.paymentSubmittedAt
                        ? ` on ${formatDateValue(payment.paymentSubmittedAt)}`
                        : ""}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      ) : null}

      <SectionCard
        id="request-package"
        title="Request plan change"
        description="Request renewal, upgrade, or billing-cycle change. Admin can confirm payment and apply discounts."
      >
        <div className="grid gap-5">
          <OwnerPackageRequestForm
            currentPlan={data.owner.plan}
            currentBillingCycle={data.owner.billingCycle}
            pendingPlan={data.pendingRequest?.requestedPlan ?? null}
            recommendedPlan={recommendedPlan}
          />
          <OwnerAddOnRequestPanel
            currentPlan={data.owner.plan}
            pendingAddOnTypes={data.pendingPayments
              .filter((payment) => payment.purchaseType !== "PLAN")
              .map((payment) => payment.purchaseType)}
          />
        </div>
      </SectionCard>

      <SectionCard
        title="Subscription history"
        description="Recent plan requests and admin decisions."
        action={<PackageCheck className="h-5 w-5 text-primary" aria-hidden="true" />}
      >
        <OwnerPackageRequestHistory requests={data.packageRequests} />
      </SectionCard>
    </div>
  );
}
