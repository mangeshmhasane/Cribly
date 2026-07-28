import Link from "next/link";
import { CreditCard, Download, IndianRupee, PackageCheck, ReceiptText } from "lucide-react";
import { CommandHero, MetricCard, SectionCard } from "@/features/admin/components/command-center";
import {
  billingCycleLabels,
  getOwnerBillingNotifications,
  ownerPackagePlanLabels,
} from "@/features/owner/packages/package-plans";
import { getOwnerPaymentsPageData } from "@/features/owner/portal/queries";
import { OwnerManualPaymentForm } from "@/features/owner/payments/components/owner-manual-payment-form";
import { OwnerRazorpayCheckoutButton } from "@/features/owner/payments/components/owner-razorpay-checkout-button";
import { getOwnerPurchaseTypeLabel } from "@/features/payments/owner-payment-types";
import { PaymentInstructionsCard } from "@/features/payments/components/payment-instructions-card";
import { PaymentTimeline } from "@/features/payments/components/payment-timeline";
import { getPaymentDocumentLabel } from "@/features/payments/payment-receipt";
import { isRazorpayConfigured } from "@/features/payments/razorpay";
import { formatDate, formatInr } from "@/lib/format";

export default async function OwnerPaymentsPage() {
  const data = await getOwnerPaymentsPageData();

  if (!data) {
    return <CommandHero eyebrow="Owner portal" title="Payments" description="No owner profile is available." />;
  }

  const amount = data.owner.planFinalAmount;
  const pendingPaymentRecords = data.planPayments.filter((payment) => payment.status === "PENDING");
  const pendingPayments = pendingPaymentRecords.length;
  const paidPayments = data.planPayments.filter((payment) => payment.status === "PAID").length;
  const pendingAmount = pendingPaymentRecords.reduce((total, payment) => total + payment.finalAmount, 0);
  const razorpayConfigured = isRazorpayConfigured();
  const billingNotifications = getOwnerBillingNotifications({
    plan: data.owner.plan,
    planExpiresAt: data.owner.planExpiresAt,
    pendingPaymentCount: pendingPayments,
    pendingPaymentAmount: pendingAmount,
  });

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="Owner payments"
        title="Payments"
        description="Track invoices, pending confirmation, receipts, and payment history."
        actions={
          <>
            <Link
              href="/owner/packages#request-package"
              className="inline-flex h-10 items-center rounded-md bg-white px-4 text-sm font-semibold text-slate-950 hover:bg-white/90"
            >
              Renew or upgrade
            </Link>
            <Link
              href="/owner/packages"
              className="inline-flex h-10 items-center rounded-md border border-white/20 px-4 text-sm font-semibold text-white hover:bg-white/10"
            >
              View plans
            </Link>
          </>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Current plan" value={ownerPackagePlanLabels[data.owner.plan]} helper="Active subscription" icon={PackageCheck} tone="purple" />
        <MetricCard
          label="Plan amount"
          value={formatInr(amount)}
          helper={`${billingCycleLabels[data.owner.billingCycle]} billing`}
          icon={IndianRupee}
          tone="emerald"
        />
        <MetricCard label="Pending payments" value={pendingPayments} helper={pendingAmount > 0 ? formatInr(pendingAmount) : "Awaiting confirmation"} icon={CreditCard} tone={pendingPayments > 0 ? "amber" : "blue"} />
        <MetricCard label="Paid invoices" value={paidPayments} helper={`${data.totalLeads} leads context`} icon={ReceiptText} tone="emerald" />
      </section>

      {billingNotifications.length > 0 ? (
        <section className="grid gap-3 md:grid-cols-2">
          {billingNotifications.map((notification) => (
            <Link
              key={notification.key}
              href={notification.href}
              className={`rounded-lg border p-4 transition-colors hover:border-primary/60 ${
                notification.tone === "rose"
                  ? "border-rose-200 bg-rose-50 text-rose-950"
                  : notification.tone === "amber"
                    ? "border-amber-200 bg-amber-50 text-amber-950"
                    : notification.tone === "emerald"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-950"
                      : "border-blue-200 bg-blue-50 text-blue-950"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <p className="font-semibold">{notification.title}</p>
                <span className="rounded-full bg-white/70 px-2 py-1 text-xs font-semibold">
                  {notification.priority}
                </span>
              </div>
              <p className="mt-1 text-sm opacity-80">{notification.message}</p>
              <p className="mt-3 text-sm font-semibold">{notification.actionLabel}</p>
            </Link>
          ))}
        </section>
      ) : null}

      {pendingPayments > 0 ? (
        <div className="grid gap-4">
          <PaymentInstructionsCard instructions={data.paymentInstructions} />
          <section className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-950">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold">Payment confirmation pending</p>
                <p className="mt-1 text-sm text-amber-900/80">
                  Submit the payment reference after paying manually. Razorpay checkout will replace this once live keys are connected.
                </p>
              </div>
              <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold">
                {formatInr(pendingAmount)}
              </span>
            </div>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {pendingPaymentRecords.map((payment) => (
                <div key={payment.id} className="rounded-lg border border-amber-200 bg-white/70 p-4 text-sm">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{payment.receiptNumber ?? "Receipt pending"}</p>
                      <p className="mt-1 text-amber-900/80">
                        {getOwnerPurchaseTypeLabel(payment.purchaseType)} - {ownerPackagePlanLabels[payment.plan]}
                      </p>
                    </div>
                    <p className="font-semibold">{formatInr(payment.finalAmount)}</p>
                  </div>
                  {payment.paymentReference ? (
                    <div className="mt-3 rounded-md bg-emerald-50 p-3 text-xs text-emerald-800">
                      Reference submitted: {payment.paymentReference}
                      {payment.manualPaymentMethod ? ` (${payment.manualPaymentMethod})` : ""}
                      {payment.paymentSubmittedAt
                        ? ` on ${formatDate(payment.paymentSubmittedAt)}`
                        : ""}
                    </div>
                  ) : null}
                  <div className="mt-3 rounded-md border border-amber-200 bg-white p-3">
                    <PaymentTimeline payment={payment} />
                  </div>
                  <div className="mt-3 rounded-md border border-amber-200 bg-white p-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-amber-900/70">
                          Online payment
                        </p>
                        <p className="mt-1 text-xs text-amber-900/75">
                          {razorpayConfigured
                            ? "Pay securely with Razorpay and activate automatically after verification."
                            : "Razorpay keys are not connected yet, so manual payment is available."}
                        </p>
                      </div>
                      <OwnerRazorpayCheckoutButton
                        paymentId={payment.id}
                        isConfigured={razorpayConfigured}
                      />
                    </div>
                  </div>
                  <OwnerManualPaymentForm
                    paymentId={payment.id}
                    defaultMethod={payment.manualPaymentMethod}
                    defaultReference={payment.paymentReference}
                    defaultNote={payment.ownerPaymentNote}
                  />
                </div>
              ))}
            </div>
          </section>
        </div>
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
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Plan</th>
                <th className="px-4 py-3 font-medium">Amount</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Provider</th>
                <th className="px-4 py-3 font-medium">Document</th>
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
                    <p className="font-medium">{getOwnerPurchaseTypeLabel(payment.purchaseType)}</p>
                    {payment.purchaseType !== "PLAN" ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Qty {payment.quantity}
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
                    {payment.paymentReference ? (
                      <p className="mt-2 text-xs text-muted-foreground">
                        Manual ref: {payment.paymentReference}
                        {payment.manualPaymentMethod ? ` (${payment.manualPaymentMethod})` : ""}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/owner/payments/${payment.id}/receipt`}
                      className="inline-flex h-9 items-center gap-2 rounded-md border px-3 text-xs font-semibold hover:bg-accent"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      Download {getPaymentDocumentLabel(payment.status).toLowerCase()}
                    </Link>
                  </td>
                </tr>
              ))}
              {data.planPayments.length === 0 ? (
                <tr>
                  <td className="px-4 py-4 text-sm text-muted-foreground" colSpan={7}>
                    No payment records yet. Request a plan change to create a pending invoice.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </SectionCard>

    </div>
  );
}
