import { BadgeCheck, Crown, Download, Home, MessageCircle, PackageCheck } from "lucide-react";
import {
  CommandHero,
  MetricCard,
  ProgressRow,
  SectionCard,
} from "@/features/admin/components/command-center";
import { OwnerPackageRequestForm } from "@/features/owner/packages/components/owner-package-request-form";
import { OwnerPackageRequestHistory } from "@/features/owner/packages/components/owner-package-request-history";
import { getOwnerPackagePageData } from "@/features/owner/packages/queries";
import {
  billingCycleLabels,
  getOwnerPlanNotifications,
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
        title="Packages"
        description="No owner profile is available for this session."
      />
    );
  }
  const notifications = getOwnerPlanNotifications({
    plan: data.owner.plan,
    planExpiresAt: data.owner.planExpiresAt,
  });

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="Subscriptions"
        title={`${ownerPackagePlanLabels[data.owner.plan]} plan`}
        description="Review current package usage, paid lead access, plan features, and upgrade requests."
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
            </div>
          ))}
        </section>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard
          label="Current package"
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
          label="Property limit"
          value={`${data.usage.activeProperties} / ${data.owner.propertyLimit}`}
          helper="Approved active listings"
          icon={Home}
          tone="blue"
        />
        <MetricCard
          label="WhatsApp leads"
          value={data.owner.whatsappLeadAccess ? "Enabled" : "Disabled"}
          helper="Package controlled"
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
        title="Request package change"
        description="Send an upgrade request to CRIBLY admin for approval."
      >
        <OwnerPackageRequestForm
          currentPlan={data.owner.plan}
          pendingPlan={data.pendingRequest?.requestedPlan ?? null}
        />
      </SectionCard>

      <SectionCard
        title="Subscription history"
        description="Recent package requests and admin decisions."
        action={<PackageCheck className="h-5 w-5 text-primary" aria-hidden="true" />}
      >
        <OwnerPackageRequestHistory requests={data.packageRequests} />
      </SectionCard>
    </div>
  );
}
