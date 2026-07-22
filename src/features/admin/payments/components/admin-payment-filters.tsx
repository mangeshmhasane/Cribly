import Link from "next/link";
import {
  adminPaymentBillingCycleOptions,
  adminPaymentPlanOptions,
  adminPaymentProviderOptions,
  adminPaymentStatusOptions,
  type AdminPaymentFilters,
} from "../search-params";
import {
  billingCycleLabels,
  ownerPackagePlanLabels,
} from "@/features/owner/packages/package-plans";

type AdminPaymentFiltersProps = {
  filters: AdminPaymentFilters;
  resultCount: number;
};

const paymentStatusLabels: Record<string, string> = {
  PENDING: "Pending",
  PAID: "Paid",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
  EXPIRED: "Expired",
};

function exportHref(filters: AdminPaymentFilters) {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value) {
      params.set(key, value);
    }
  });

  const query = params.toString();
  return query ? `/admin/payments/export?${query}` : "/admin/payments/export";
}

export function AdminPaymentFilters({ filters, resultCount }: AdminPaymentFiltersProps) {
  return (
    <form action="/admin/payments" className="grid gap-4 rounded-lg border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-normal">Payment controls</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {resultCount} payment record{resultCount === 1 ? "" : "s"} in current view
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={exportHref(filters)}
            className="inline-flex h-10 items-center rounded-md border px-4 text-sm font-medium hover:bg-accent"
          >
            Export CSV
          </Link>
          <Link
            href="/admin/payments"
            className="inline-flex h-10 items-center rounded-md border px-4 text-sm font-medium hover:bg-accent"
          >
            Clear filters
          </Link>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(220px,1fr)_150px_150px_160px_150px_150px_150px_auto]">
        <label className="grid gap-1 text-sm font-medium">
          Search
          <input
            name="q"
            defaultValue={filters.q ?? ""}
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            placeholder="Owner, phone, email, receipt"
          />
        </label>

        <label className="grid gap-1 text-sm font-medium">
          Status
          <select
            name="status"
            defaultValue={filters.status ?? ""}
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="">All status</option>
            {adminPaymentStatusOptions.map((status) => (
              <option key={status} value={status}>
                {paymentStatusLabels[status]}
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-1 text-sm font-medium">
          Plan
          <select
            name="plan"
            defaultValue={filters.plan ?? ""}
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="">All plans</option>
            {adminPaymentPlanOptions.map((plan) => (
              <option key={plan} value={plan}>
                {ownerPackagePlanLabels[plan]}
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-1 text-sm font-medium">
          Billing
          <select
            name="billingCycle"
            defaultValue={filters.billingCycle ?? ""}
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="">All cycles</option>
            {adminPaymentBillingCycleOptions.map((cycle) => (
              <option key={cycle} value={cycle}>
                {billingCycleLabels[cycle]}
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-1 text-sm font-medium">
          Provider
          <select
            name="provider"
            defaultValue={filters.provider ?? ""}
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="">All providers</option>
            {adminPaymentProviderOptions.map((provider) => (
              <option key={provider} value={provider}>
                {provider === "MANUAL" ? "Manual" : "Razorpay"}
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-1 text-sm font-medium">
          From
          <input
            name="from"
            type="date"
            defaultValue={filters.from ?? ""}
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </label>

        <label className="grid gap-1 text-sm font-medium">
          To
          <input
            name="to"
            type="date"
            defaultValue={filters.to ?? ""}
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </label>

        <button
          type="submit"
          className="h-10 self-end rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Apply
        </button>
      </div>
    </form>
  );
}
