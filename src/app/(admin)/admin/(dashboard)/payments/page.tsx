import Link from "next/link";
import {
  AlertTriangle,
  BadgeIndianRupee,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Download,
  FileText,
  IndianRupee,
  ReceiptText,
  WalletCards,
} from "lucide-react";
import {
  CommandHero,
  MetricCard,
  ProgressRow,
  SectionCard,
} from "@/features/admin/components/command-center";
import { AdminPaymentSettingsForm } from "@/features/admin/payments/components/admin-payment-settings-form";
import { AdminPaymentFilters } from "@/features/admin/payments/components/admin-payment-filters";
import { AdminCreateOwnerInvoiceForm } from "@/features/admin/payments/components/admin-create-owner-invoice-form";
import { AdminRazorpayReadinessCard } from "@/features/admin/payments/components/admin-razorpay-readiness-card";
import { getAdminPaymentOperationsData } from "@/features/admin/payments/queries";
import {
  markOwnerPlanPaymentPaidFromOperations,
  updateOwnerPlanPaymentStatusFromOperations,
} from "@/features/admin/payments/actions";
import {
  parseAdminPaymentFilters,
  type AdminPaymentSearchParamsInput,
} from "@/features/admin/payments/search-params";
import {
  billingCycleLabels,
  ownerPackagePlanConfig,
  ownerPackagePlanLabels,
} from "@/features/owner/packages/package-plans";
import { PaymentInstructionsCard } from "@/features/payments/components/payment-instructions-card";
import { getOwnerPurchaseTypeLabel } from "@/features/payments/owner-payment-types";
import { PaymentTimeline } from "@/features/payments/components/payment-timeline";
import { getPaymentDocumentLabel } from "@/features/payments/payment-receipt";
import { formatDate, formatInr } from "@/lib/format";
import { cn } from "@/lib/utils";

type AdminPaymentsPageProps = {
  searchParams?: Promise<AdminPaymentSearchParamsInput>;
};

const paymentStatusClasses: Record<string, string> = {
  PENDING: "bg-amber-50 text-amber-700 border-amber-200",
  PAID: "bg-emerald-50 text-emerald-700 border-emerald-200",
  FAILED: "bg-rose-50 text-rose-700 border-rose-200",
  CANCELLED: "bg-slate-100 text-slate-700 border-slate-200",
  EXPIRED: "bg-rose-50 text-rose-700 border-rose-200",
};

const manualPaymentMethodLabels: Record<string, string> = {
  UPI: "UPI",
  BANK_TRANSFER: "Bank transfer",
  CASH: "Cash",
  OTHER: "Other",
};

function getManualMethodLabel(value: string | null) {
  return value ? manualPaymentMethodLabels[value] ?? value : "Not shared";
}

function daysUntil(date: Date | null) {
  if (!date) {
    return null;
  }

  return Math.ceil((new Date(date).getTime() - Date.now()) / 86400000);
}

function PaymentStatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold",
        paymentStatusClasses[status] ?? paymentStatusClasses.CANCELLED,
      )}
    >
      {status.charAt(0) + status.slice(1).toLowerCase()}
    </span>
  );
}

function OwnerRenewalRow({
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
    <div className="rounded-lg border bg-background p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href={`/admin/owners/${owner.id}`} className="font-semibold hover:text-primary">
            {owner.ownerName}
          </Link>
          <p className="mt-1 text-sm text-muted-foreground">
            {ownerPackagePlanLabels[owner.plan]} - {billingCycleLabels[owner.billingCycle]} -{" "}
            {formatInr(owner.planFinalAmount)}
          </p>
        </div>
        <span
          className={cn(
            "rounded-full px-2.5 py-1 text-xs font-semibold",
            tone === "rose" ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-700",
          )}
        >
          {remainingDays === null
            ? "No expiry"
            : remainingDays < 0
              ? `${Math.abs(remainingDays)} days overdue`
              : `${remainingDays} days left`}
        </span>
      </div>
      <div className="mt-3 grid gap-2 text-sm text-muted-foreground sm:grid-cols-3">
        <span>{owner.contactPhone ?? "No phone"}</span>
        <span>{owner._count.properties} properties</span>
        <span>{owner._count.leads} leads</span>
      </div>
    </div>
  );
}

export default async function AdminPaymentsPage({ searchParams }: AdminPaymentsPageProps) {
  const filters = parseAdminPaymentFilters((await searchParams) ?? {});
  const data = await getAdminPaymentOperationsData(filters);
  const totalPaymentValue = data.stats.paidAmount + data.stats.pendingAmount;
  const pendingInvoices = data.payments.filter((payment) => payment.status === "PENDING");

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="Revenue operations"
        title="Payments"
        description="Track owner invoices, paid receipts, pending confirmations, renewal risks, and plan revenue from one admin workspace."
        actions={
          <>
            <Link
              href="/admin/owners/package-requests"
              className="inline-flex h-10 items-center rounded-md bg-white px-4 text-sm font-semibold text-slate-950 hover:bg-white/90"
            >
              Package requests
            </Link>
            <Link
              href="/admin/modules/reports"
              className="inline-flex h-10 items-center rounded-md border border-white/25 px-4 text-sm font-semibold text-white hover:bg-white/10"
            >
              Revenue reports
            </Link>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-lg border border-white/10 bg-white/10 p-4">
            <p className="text-sm text-white/65">Paid revenue</p>
            <p className="mt-2 text-2xl font-semibold">{formatInr(data.stats.paidAmount)}</p>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/10 p-4">
            <p className="text-sm text-white/65">Pending invoice value</p>
            <p className="mt-2 text-2xl font-semibold">{formatInr(data.stats.pendingAmount)}</p>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/10 p-4">
            <p className="text-sm text-white/65">Discounts approved</p>
            <p className="mt-2 text-2xl font-semibold">{formatInr(data.stats.discountAmount)}</p>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/10 p-4">
            <p className="text-sm text-white/65">Renewal attention</p>
            <p className="mt-2 text-2xl font-semibold">
              {data.stats.expiringOwners + data.stats.expiredOwners}
            </p>
          </div>
        </div>
      </CommandHero>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard
          label="Total invoices"
          value={data.stats.totalPayments}
          helper="All owner plan payments"
          icon={ReceiptText}
          tone="blue"
        />
        <MetricCard
          label="Pending"
          value={data.stats.pendingPayments}
          helper={formatInr(data.stats.pendingAmount)}
          icon={CalendarClock}
          tone={data.stats.pendingPayments > 0 ? "amber" : "slate"}
        />
        <MetricCard
          label="Paid"
          value={data.stats.paidPayments}
          helper={formatInr(data.stats.paidAmount)}
          icon={CheckCircle2}
          tone="emerald"
        />
        <MetricCard
          label="Failed / cancelled"
          value={data.stats.failedPayments}
          helper="Needs cleanup or follow-up"
          icon={AlertTriangle}
          tone={data.stats.failedPayments > 0 ? "rose" : "slate"}
        />
        <MetricCard
          label="Expiring soon"
          value={data.stats.expiringOwners}
          helper="Next 15 days"
          icon={WalletCards}
          tone={data.stats.expiringOwners > 0 ? "amber" : "slate"}
        />
      </section>

      <AdminPaymentFilters filters={filters} resultCount={data.payments.length} />

      <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <PaymentInstructionsCard
          instructions={data.paymentInstructions}
          title="Owner-facing payment instructions"
          description="This is exactly what owners see before submitting a manual payment reference."
        />
        <SectionCard
          title="Edit payment destination"
          description="Update CRIBLY UPI, bank, QR/link, cash, and support details shown to all owners."
        >
          <AdminPaymentSettingsForm instructions={data.paymentInstructions} />
        </SectionCard>
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.85fr_1.15fr]">
        <SectionCard
          title="Razorpay automation readiness"
          description="Online checkout uses environment keys. Secrets are never shown here."
        >
          <AdminRazorpayReadinessCard />
        </SectionCard>

        <SectionCard
          title="Create owner invoice"
          description="Create a pending invoice for plan purchase, PG verification, or extra property access. Existing mark-paid controls activate it after payment."
        >
          <AdminCreateOwnerInvoiceForm owners={data.ownersForInvoice} />
        </SectionCard>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <SectionCard
          title="Pending payment desk"
          description="Confirm manual payments and activate owner plan access from the operations queue."
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="border-b text-xs uppercase tracking-normal text-muted-foreground">
                <tr>
                  <th className="px-3 py-3 font-semibold">Invoice</th>
                  <th className="px-3 py-3 font-semibold">Owner</th>
                  <th className="px-3 py-3 font-semibold">Plan</th>
                  <th className="px-3 py-3 font-semibold">Amount</th>
                  <th className="px-3 py-3 font-semibold">Reference</th>
                  <th className="px-3 py-3 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {pendingInvoices.map((payment) => (
                  <tr key={payment.id} className="align-top">
                    <td className="px-3 py-4">
                      <p className="font-semibold">{payment.receiptNumber ?? "Pending receipt"}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{payment.provider}</p>
                      <Link
                        href={`/admin/payments/${payment.id}/receipt`}
                        className="mt-2 inline-flex h-8 items-center gap-1.5 rounded-md border px-2 text-xs font-semibold hover:bg-accent"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        {getPaymentDocumentLabel(payment.status)}
                      </Link>
                    </td>
                    <td className="px-3 py-4">
                      <Link
                        href={`/admin/owners/${payment.owner.id}`}
                        className="font-semibold hover:text-primary"
                      >
                        {payment.ownerName}
                      </Link>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {payment.owner.contactPhone ?? payment.owner.contactEmail ?? "No contact"}
                      </p>
                    </td>
                    <td className="px-3 py-4">
                      <p className="font-medium">{getOwnerPurchaseTypeLabel(payment.purchaseType)}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {ownerPackagePlanLabels[payment.plan]} - {billingCycleLabels[payment.billingCycle]}
                      </p>
                    </td>
                    <td className="px-3 py-4">
                      <p className="font-semibold">{formatInr(payment.finalAmount)}</p>
                      {payment.discountAmount > 0 ? (
                        <p className="mt-1 text-xs text-emerald-700">
                          {formatInr(payment.discountAmount)} discount
                        </p>
                      ) : null}
                    </td>
                    <td className="px-3 py-4">
                      <p className="font-medium">
                        {payment.paymentReference ?? "Reference not submitted"}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {getManualMethodLabel(payment.manualPaymentMethod)}
                      </p>
                      {payment.paymentSubmittedAt ? (
                        <p className="mt-1 text-xs text-muted-foreground">
                          Submitted {formatDate(payment.paymentSubmittedAt)}
                        </p>
                      ) : (
                        <p className="mt-1 text-xs text-muted-foreground">
                          Invoice created {formatDate(payment.createdAt)}
                        </p>
                      )}
                      {payment.ownerPaymentNote ? (
                        <p className="mt-2 max-w-56 text-xs text-muted-foreground">
                          {payment.ownerPaymentNote}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-3 py-4">
                      <form action={markOwnerPlanPaymentPaidFromOperations} className="grid gap-2">
                        <input type="hidden" name="paymentId" value={payment.id} />
                        <div className="grid gap-2 sm:grid-cols-[120px_1fr]">
                          <select
                            name="manualPaymentMethod"
                            defaultValue={payment.manualPaymentMethod ?? ""}
                            className="h-9 rounded-md border bg-background px-2 text-xs outline-none focus:ring-2 focus:ring-ring"
                          >
                            <option value="">Mode</option>
                            <option value="UPI">UPI</option>
                            <option value="BANK_TRANSFER">Bank</option>
                            <option value="CASH">Cash</option>
                            <option value="OTHER">Other</option>
                          </select>
                          <input
                            name="paymentReference"
                            defaultValue={payment.paymentReference ?? ""}
                            className="h-9 rounded-md border bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-ring"
                            placeholder="UTR / ref"
                          />
                        </div>
                        <input
                          name="adminNote"
                          className="h-9 w-full rounded-md border bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-ring"
                          placeholder="Admin note"
                        />
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="submit"
                            className="inline-flex h-9 w-fit items-center rounded-md bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            Mark paid
                          </button>
                        </div>
                      </form>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {(["FAILED", "CANCELLED", "EXPIRED"] as const).map((status) => (
                          <form key={status} action={updateOwnerPlanPaymentStatusFromOperations}>
                            <input type="hidden" name="paymentId" value={payment.id} />
                            <input type="hidden" name="status" value={status} />
                            <input
                              type="hidden"
                              name="adminNote"
                              value={`Payment marked ${status.toLowerCase()} from payment desk.`}
                            />
                            <button
                              type="submit"
                              className="inline-flex h-8 items-center rounded-md border px-2 text-xs font-semibold text-muted-foreground hover:bg-accent"
                            >
                              {status === "FAILED"
                                ? "Fail"
                                : status === "CANCELLED"
                                  ? "Cancel"
                                  : "Expire"}
                            </button>
                          </form>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
                {pendingInvoices.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-3 py-8 text-center text-muted-foreground">
                      No pending invoices right now.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </SectionCard>

        <SectionCard
          title="Plan revenue pivot"
          description="Paid invoice value by owner plan."
          action={<BadgeIndianRupee className="h-5 w-5 text-emerald-600" aria-hidden="true" />}
        >
          <div className="grid gap-4">
            {data.planRevenue.map((plan) => {
              const limit = Math.max(totalPaymentValue, 1);

              return (
                <div key={plan.plan} className="rounded-lg border bg-background p-4">
                  <div className="flex items-start justify-between gap-3">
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
                      total={limit}
                      tone={
                        plan.plan === "ENTERPRISE"
                          ? "bg-purple-600"
                          : plan.plan === "PREMIUM"
                            ? "bg-blue-600"
                            : "bg-emerald-600"
                      }
                    />
                  </div>
                  {plan.discountAmount > 0 ? (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Discount given: {formatInr(plan.discountAmount)}
                    </p>
                  ) : null}
                </div>
              );
            })}
            {data.planRevenue.length === 0 ? (
              <p className="rounded-lg border bg-background p-4 text-sm text-muted-foreground">
                Paid plan revenue will appear here after admin confirms payments.
              </p>
            ) : null}
          </div>
        </SectionCard>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <SectionCard
          title="Payment lifecycle timeline"
          description="Latest invoice state across owner submission, admin verification, and plan expiry."
        >
          <div className="grid gap-3 md:grid-cols-2">
            {data.payments.slice(0, 4).map((payment) => (
              <div key={payment.id} className="rounded-lg border bg-background p-4">
                <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{payment.receiptNumber ?? "Pending receipt"}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {payment.ownerName} - {formatInr(payment.finalAmount)}
                    </p>
                  </div>
                  <PaymentStatusBadge status={payment.status} />
                </div>
                <PaymentTimeline payment={payment} />
              </div>
            ))}
            {data.payments.length === 0 ? (
              <p className="rounded-lg border bg-background p-4 text-sm text-muted-foreground">
                No payment lifecycle activity yet.
              </p>
            ) : null}
          </div>
        </SectionCard>

        <SectionCard
          title="Recent payment and webhook audit"
          description="Admin, system, and Razorpay webhook actions recorded for owner payments."
        >
          <div className="grid gap-3">
            {data.recentPaymentAuditLogs.map((log) => {
              const payment = data.payments.find((item) => item.id === log.entityId);

              return (
                <div key={log.id} className="rounded-lg border bg-background p-3 text-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">
                        {log.action.replaceAll("_", " ").toLowerCase()}
                      </p>
                      <p className="mt-1 text-muted-foreground">
                        {payment?.receiptNumber ?? payment?.ownerName ?? "Payment record"}
                      </p>
                    </div>
                    <span className="text-xs text-muted-foreground">{formatDate(log.createdAt)}</span>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    By {log.adminUser?.name ?? log.adminUser?.email ?? "System"}
                  </p>
                </div>
              );
            })}
            {data.recentPaymentAuditLogs.length === 0 ? (
              <p className="rounded-lg border bg-background p-4 text-sm text-muted-foreground">
                No payment audit entries yet.
              </p>
            ) : null}
          </div>
        </SectionCard>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <SectionCard
          title="Renewal watchlist"
          description="Paid owners whose access expires in the next 15 days."
        >
          <div className="grid gap-3">
            {data.expiringOwners.map((owner) => (
              <OwnerRenewalRow key={owner.id} owner={owner} tone="amber" />
            ))}
            {data.expiringOwners.length === 0 ? (
              <p className="rounded-lg border bg-background p-4 text-sm text-muted-foreground">
                No paid owner plans are expiring in the next 15 days.
              </p>
            ) : null}
          </div>
        </SectionCard>

        <SectionCard
          title="Expired paid plans"
          description="Owners who may lose paid lead and visibility access unless renewed."
        >
          <div className="grid gap-3">
            {data.expiredOwners.map((owner) => (
              <OwnerRenewalRow key={owner.id} owner={owner} tone="rose" />
            ))}
            {data.expiredOwners.length === 0 ? (
              <p className="rounded-lg border bg-background p-4 text-sm text-muted-foreground">
                No expired paid plans right now.
              </p>
            ) : null}
          </div>
        </SectionCard>
      </section>

      <SectionCard
        title="Payment ledger"
        description="Recent owner plan invoices, payment status, provider, admin marker, and expiry."
        action={<CreditCard className="h-5 w-5 text-blue-600" aria-hidden="true" />}
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1120px] text-left text-sm">
            <thead className="border-b text-xs uppercase tracking-normal text-muted-foreground">
              <tr>
                <th className="px-3 py-3 font-semibold">Receipt</th>
                <th className="px-3 py-3 font-semibold">Owner</th>
                <th className="px-3 py-3 font-semibold">Plan</th>
                <th className="px-3 py-3 font-semibold">Base</th>
                <th className="px-3 py-3 font-semibold">Discount</th>
                <th className="px-3 py-3 font-semibold">Final</th>
                <th className="px-3 py-3 font-semibold">Status</th>
                <th className="px-3 py-3 font-semibold">Reference</th>
                <th className="px-3 py-3 font-semibold">Paid / Expiry</th>
                <th className="px-3 py-3 font-semibold">Admin</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {data.payments.map((payment) => (
                <tr key={payment.id} className="align-top">
                  <td className="px-3 py-4">
                    <p className="font-semibold">{payment.receiptNumber ?? "Not generated"}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{payment.provider}</p>
                    <Link
                      href={`/admin/payments/${payment.id}/receipt`}
                      className="mt-2 inline-flex h-8 items-center gap-1.5 rounded-md border px-2 text-xs font-semibold hover:bg-accent"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      Download
                    </Link>
                  </td>
                  <td className="px-3 py-4">
                    <Link
                      href={`/admin/owners/${payment.owner.id}`}
                      className="font-semibold hover:text-primary"
                    >
                      {payment.ownerName}
                    </Link>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {payment.owner._count.properties} properties - {payment.owner._count.leads} leads
                    </p>
                  </td>
                  <td className="px-3 py-4">
                    <p>{getOwnerPurchaseTypeLabel(payment.purchaseType)}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {ownerPackagePlanLabels[payment.plan]} - {billingCycleLabels[payment.billingCycle]}
                    </p>
                    {payment.purchaseType !== "PLAN" ? (
                      <p className="mt-1 text-xs text-muted-foreground">Qty {payment.quantity}</p>
                    ) : null}
                  </td>
                  <td className="px-3 py-4">{formatInr(payment.baseAmount)}</td>
                  <td className="px-3 py-4">
                    {payment.discountAmount > 0 ? (
                      <div>
                        <p className="text-emerald-700">{formatInr(payment.discountAmount)}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {payment.discountType === "PERCENT"
                            ? `${payment.discountValue}%`
                            : payment.discountType === "FIXED"
                              ? "Fixed"
                              : "None"}
                        </p>
                      </div>
                    ) : (
                      <span className="text-muted-foreground">None</span>
                    )}
                  </td>
                  <td className="px-3 py-4 font-semibold">{formatInr(payment.finalAmount)}</td>
                  <td className="px-3 py-4">
                    <PaymentStatusBadge status={payment.status} />
                  </td>
                  <td className="px-3 py-4">
                    <p>{payment.paymentReference ?? "Not shared"}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {getManualMethodLabel(payment.manualPaymentMethod)}
                    </p>
                    {payment.paymentSubmittedAt ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Submitted {formatDate(payment.paymentSubmittedAt)}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-3 py-4">
                    <p>{payment.paidAt ? formatDate(payment.paidAt) : "Not paid"}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {payment.expiresAt ? `Expires ${formatDate(payment.expiresAt)}` : "No expiry"}
                    </p>
                  </td>
                  <td className="px-3 py-4">
                    <p>{payment.markedBy?.name ?? payment.markedBy?.email ?? "System"}</p>
                    {payment.packageRequest ? (
                      <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <FileText className="h-3 w-3" aria-hidden="true" />
                        {payment.packageRequest.status.toLowerCase()}
                      </p>
                    ) : null}
                  </td>
                </tr>
              ))}
              {data.payments.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-3 py-8 text-center text-muted-foreground">
                    No owner payment records yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <SectionCard
        title="Pricing reference"
        description="Current package base pricing used before admin discounts."
        action={<IndianRupee className="h-5 w-5 text-emerald-600" aria-hidden="true" />}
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
    </div>
  );
}

