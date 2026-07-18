import { CreditCard, IndianRupee, PackageCheck, ReceiptText } from "lucide-react";
import { CommandHero, MetricCard, SectionCard } from "@/features/admin/components/command-center";
import {
  billingCycleLabels,
  ownerPackagePlanLabels,
} from "@/features/owner/packages/package-plans";
import { getOwnerPaymentsPageData } from "@/features/owner/portal/queries";
import { formatDate, formatInr } from "@/lib/format";

export default async function OwnerPaymentsPage() {
  const data = await getOwnerPaymentsPageData();

  if (!data) {
    return <CommandHero eyebrow="Owner portal" title="Payments" description="No owner profile is available." />;
  }

  const amount = data.owner.planFinalAmount;

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="Owner portal"
        title="Payments"
        description="Track current package billing context and package request payment status."
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Current plan" value={ownerPackagePlanLabels[data.owner.plan]} helper="Active subscription" icon={PackageCheck} tone="purple" />
        <MetricCard
          label="Package amount"
          value={formatInr(amount)}
          helper={`${billingCycleLabels[data.owner.billingCycle]} billing`}
          icon={IndianRupee}
          tone="emerald"
        />
        <MetricCard label="Active properties" value={data.activeProperties} helper={`${data.owner.propertyLimit} property limit`} icon={CreditCard} tone="blue" />
        <MetricCard label="Total leads" value={data.totalLeads} helper="Billing context" icon={ReceiptText} tone="amber" />
      </section>

      <SectionCard title="Payment and package history" description="Package requests act as payment/subscription history for this MVP.">
        <div className="grid gap-3">
          {data.packageRequests.map((request) => (
            <div key={request.id} className="rounded-lg border p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">
                  {ownerPackagePlanLabels[request.currentPlan]} to {ownerPackagePlanLabels[request.requestedPlan]}
                </p>
                <span className="rounded-full bg-secondary px-2 py-1 text-xs font-semibold">{request.status}</span>
              </div>
              <p className="mt-1 text-muted-foreground">
                {billingCycleLabels[request.billingCycle]} - requested {formatDate(request.createdAt)}
              </p>
              <p className="mt-2 font-semibold">
                {formatInr(request.finalAmount ?? request.baseAmount ?? 0)}
                {request.discountAmount ? (
                  <span className="ml-2 text-xs font-medium text-emerald-700">
                    {formatInr(request.discountAmount)} discount
                  </span>
                ) : null}
              </p>
              {request.expiresAt ? (
                <p className="mt-1 text-muted-foreground">Expires {formatDate(request.expiresAt)}</p>
              ) : null}
              {request.adminNote ? <p className="mt-2 text-muted-foreground">{request.adminNote}</p> : null}
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
