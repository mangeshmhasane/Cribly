import Link from "next/link";
import {
  BadgeCheck,
  CheckCircle2,
  Crown,
  Download,
  Home,
  MessageCircle,
  PackageCheck,
  ReceiptText,
  XCircle,
} from "lucide-react";
import {
  CommandHero,
  MetricCard,
  ProgressRow,
  SectionCard,
} from "@/features/admin/components/command-center";
import { OwnerPackageRequestForm } from "@/features/owner/packages/components/owner-package-request-form";
import { OwnerPackageRequestHistory } from "@/features/owner/packages/components/owner-package-request-history";
import { getOwnerPackagePageData } from "@/features/owner/packages/queries";
import { PaymentInstructionsCard } from "@/features/payments/components/payment-instructions-card";
import {
  billingCycleLabels,
  getOwnerBillingNotifications,
  getOwnerPlanFeatureRows,
  ownerPackagePlanConfig,
  ownerPackagePlanLabels,
  ownerPackagePlans,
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
        title="Subscriptions"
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
  const currentPlanFeatures = getOwnerPlanFeatureRows(data.owner.plan);
  const currentPlanConfig = ownerPackagePlanConfig[data.owner.plan];

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="Subscriptions"
        title={`${ownerPackagePlanLabels[data.owner.plan]} plan`}
        description="Review current plan usage, lead access, pending invoices, renewals, and upgrade requests."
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

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
          <MetricCard
          label="Current plan"
          value={ownerPackagePlanLabels[data.owner.plan]}
          helper={`${billingCycleLabels[data.owner.billingCycle]} - expires ${formatDateValue(
            data.owner.planExpiresAt,
          )}`}
          icon={Crown}
          tone="purple"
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
          value={`${data.usage.activeProperties} / ${data.owner.propertyLimit}`}
          helper="Approved active listings"
          icon={Home}
          tone="blue"
        />
        <MetricCard
          label="WhatsApp leads"
          value={data.owner.whatsappLeadAccess ? "Enabled" : "Disabled"}
          helper="Plan controlled"
          icon={MessageCircle}
          tone={data.owner.whatsappLeadAccess ? "emerald" : "slate"}
        />
        <MetricCard
          label="Lead export"
          value={data.owner.leadExportAccess ? "Enabled" : "Disabled"}
          helper={`${data.usage.exportedReadyLeads} leads ready`}
          icon={Download}
          tone={data.owner.leadExportAccess ? "emerald" : "slate"}
        />
      </section>

      <SectionCard
        title="What your current plan unlocks"
        description={`${currentPlanConfig.highlight}. ${currentPlanConfig.description}`}
        action={
          <Link href="#request-package" className="text-sm font-medium text-primary hover:underline">
            Change plan
          </Link>
        }
      >
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {currentPlanFeatures.map((feature) => (
            <div key={feature.label} className="rounded-lg border bg-background p-4">
              <div className="flex items-start gap-3">
                {feature.enabled ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
                ) : (
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                )}
                <div>
                  <p className="font-semibold">{feature.label}</p>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">{feature.helper}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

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
                        {ownerPackagePlanLabels[payment.plan]} - {billingCycleLabels[payment.billingCycle]}
                      </p>
                      <p className="mt-1 text-muted-foreground">
                        {payment.receiptNumber ?? "Receipt pending"} - {formatInr(payment.finalAmount)}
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
        title="Choose a plan that fits you"
        description="Pricing follows the revised CRIBLY revenue model. Final discount is controlled by admin approval."
      >
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {ownerPackagePlans.map((plan) => {
            const config = ownerPackagePlanConfig[plan];
            const isCurrent = plan === data.owner.plan;

            return (
              <div
                key={plan}
                className={`rounded-lg border p-4 ${
                  isCurrent ? "border-primary bg-blue-50/50 shadow-sm" : "bg-background"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm text-muted-foreground">{config.highlight}</p>
                    <h2 className="mt-1 text-xl font-semibold">{ownerPackagePlanLabels[plan]}</h2>
                  </div>
                  {isCurrent ? (
                    <span className="rounded-full bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground">
                      Current
                    </span>
                  ) : null}
                </div>
                <p className="mt-3 text-2xl font-semibold">
                  {formatInr(config.prices.MONTHLY)}
                  <span className="text-sm font-normal text-muted-foreground"> / month</span>
                </p>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">{config.description}</p>
                <div className="mt-4 grid gap-2 text-sm">
                  <p className="flex items-center gap-2">
                    <BadgeCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    Up to {config.propertyLimit} active properties
                  </p>
                  <p className="flex items-center gap-2">
                    <BadgeCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    {config.dashboardLevel} dashboard
                  </p>
                  <p className="flex items-center gap-2">
                    <BadgeCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    {config.whatsappLeadAccess ? "WhatsApp lead access" : "Standard lead view"}
                  </p>
                  <p className="flex items-center gap-2">
                    <BadgeCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    {config.leadExportAccess ? "Lead export included" : "Manual lead handling"}
                  </p>
                  <p className="flex items-center gap-2">
                    <BadgeCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    {config.rankingPlacement ? "Featured placement" : "Standard listing rank"}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </SectionCard>

      <SectionCard
        id="request-package"
        title="Request plan change"
        description="Request renewal, upgrade, or billing-cycle change. Admin can confirm payment and apply discounts."
      >
        <OwnerPackageRequestForm
          currentPlan={data.owner.plan}
          currentBillingCycle={data.owner.billingCycle}
          pendingPlan={data.pendingRequest?.requestedPlan ?? null}
        />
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
