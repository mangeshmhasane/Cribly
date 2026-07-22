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
  const pendingPayments = data.planPayments.filter((payment) => payment.status === "PENDING").length;
  const paidPayments = data.planPayments.filter((payment) => payment.status === "PAID").length;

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
        <MetricCard label="Pending payments" value={pendingPayments} helper="Awaiting confirmation" icon={CreditCard} tone={pendingPayments > 0 ? "amber" : "blue"} />
        <MetricCard label="Paid invoices" value={paidPayments} helper={`${data.totalLeads} leads context`} icon={ReceiptText} tone="emerald" />
      </section>

      {pendingPayments > 0 ? (
        <section className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-950">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold">Payment confirmation pending</p>
              <p className="mt-1 text-sm text-amber-900/80">
                Razorpay checkout is not live yet. These invoices are ready for online payment once keys are connected; admin can confirm manual payment now.
              </p>
            </div>
            <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold">
              {pendingPayments} pending
            </span>
          </div>
        </section>
      ) : null}

      <SectionCard
        title="Payment history"
        description="Manual payments are tracked now. Razorpay IDs will appear here once live checkout is connected."
      >
        <div className="overflow-hidden rounded-md border">
          <table className="w-full border-collapse text-sm">
            <thead className="bg-muted text-left">
              <tr>
                <th className="px-4 py-3 font-medium">Invoice</th>
                <th className="px-4 py-3 font-medium">Plan</th>
                <th className="px-4 py-3 font-medium">Amount</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Provider</th>
              </tr>
            </thead>
            <tbody>
              {data.planPayments.map((payment) => (
                <tr key={payment.id} className="border-t">
                  <td className="px-4 py-3">
                    <p className="font-medium">{payment.receiptNumber ?? "Receipt pending"}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Created {formatDate(payment.createdAt)}
                    </p>
                    {payment.paidAt ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Paid {formatDate(payment.paidAt)}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    <p>{ownerPackagePlanLabels[payment.plan]}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {billingCycleLabels[payment.billingCycle]}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold">{formatInr(payment.finalAmount)}</p>
                    {payment.discountAmount > 0 ? (
                      <p className="mt-1 text-xs text-emerald-700">
                        {formatInr(payment.discountAmount)} discount
                      </p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-secondary px-2 py-1 text-xs font-semibold">
                      {payment.status}
                    </span>
                    {payment.expiresAt ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Expires {formatDate(payment.expiresAt)}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    <p>{payment.provider}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {payment.providerPaymentId ?? payment.providerOrderId ?? "Razorpay not connected"}
                    </p>
                    {payment.status === "PENDING" ? (
                      <span className="mt-2 inline-flex h-8 items-center rounded-md border px-3 text-xs font-semibold text-muted-foreground">
                        Pay now coming soon
                      </span>
                    ) : null}
                  </td>
                </tr>
              ))}
              {data.planPayments.length === 0 ? (
                <tr>
                  <td className="px-4 py-4 text-sm text-muted-foreground" colSpan={5}>
                    No payment records yet. Request a package to create a pending invoice.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <SectionCard title="Package request history" description="Admin decisions linked to package changes.">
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
              <p className="mt-2 font-semibold">{formatInr(request.finalAmount ?? request.baseAmount ?? 0)}</p>
              {request.adminNote ? <p className="mt-2 text-muted-foreground">{request.adminNote}</p> : null}
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
